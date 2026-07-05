import { isValidObjectId } from 'mongoose';
import { generateThumbnailUrl, uploadToCloudinary } from '../config/cloudnaryConnect.js';
import { ChatType, messageType, NotificationType } from '../constant.js';
import Chat from '../models/chat.model.js';
import Message from '../models/message.model.js';
import { CHAT_EVENTS, MESSAGE_EVENTS } from '../socket/socketEvents.js';
import { onlineUsers } from '../socket/onlineUsers.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { capitalizeWords, sanitizeChat, sanitizeMessage, sanitizeUser } from '../utils/utils.js';
import User from '../models/user.model.js';
import { sendPushNotificationMulticast } from '../utils/notification.service.js';

/**
 * Handles uploading and sending a file message in an existing or newly created personal chat.
 *
 * Accepts image, audio, video, and generic file uploads, persists the message attachment metadata,
 * updates unread counts, emits socket events, and sends push notifications to other chat members.
 *
 * @param {import('express').Request} req - Express request containing the authenticated user, upload, and message payload.
 * @param {import('express').Response} res - Express response used to return the created message data.
 * @returns {Promise<void>} Sends a `201` response with the created message and optional new chat details.
 */
export const sendFile = asyncHandler(async (req, res) => {
  let chatId = req.body?.chatId?.trim();
  const text = req.body?.text?.trim() ?? '';
  const receiverId = req.body?.receiverId?.trim();
  const duration = req.body?.duration?.trim();
  const waveform = req.body?.waveform;
  const fileBlob = req.file;
  const senderId = req.user._id;

  if (!fileBlob) {
    throw new ApiError(400, 'File is required');
  }

  let { chat, newChatCreated } = await getOrCreateChat(chatId, senderId, receiverId, req);
  if (newChatCreated) {
    chatId = chat._id.toString();
  }

  if (!chat) {
    throw new ApiError(404, 'Chat not found');
  }

  const mimeType = fileBlob.mimetype;
  const isImage = mimeType.startsWith('image/');
  const isAudio = mimeType.startsWith('audio/');
  const isVideo = mimeType.startsWith('video/');
  const isFile = !isImage && !isVideo && !isAudio;
  const fileType = isImage
    ? messageType.IMAGE
    : isAudio
      ? messageType.AUDIO
      : isVideo
        ? messageType.VIDEO
        : messageType.FILE;

  if (isVideo && fileBlob.size > process.env.VIDEO_UPLOAD_FILE_SIZE) {
    throw new ApiError(400, 'Video size must be less than 20 MB');
  } else if (!isVideo && fileBlob.size > process.env.UPLOAD_FILE_SIZE) {
    throw new ApiError(400, 'File size must be less than 8 MB');
  }

  // audio file must have duration and waveform
  if (isAudio && (!duration || !waveform)) {
    throw new ApiError(404, 'Audio file details are missing!');
  }

  const uploadedFile = await uploadToCloudinary({
    file: fileBlob,
    fileName: `file_${senderId.toString()}_${Date.now()}`,
    folder: process.env.FILE_MESSAGE_FOLDER_NAME,
    quality: 20,
  });

  let thumbnailUrl = '';
  if (isVideo) {
    thumbnailUrl = generateThumbnailUrl(uploadedFile.public_id, uploadedFile.resource_type);
  }

  const message = await Message.create({
    chat: chat._id,
    sender: senderId,
    type: fileType,
    text: text,
    attachments: [
      {
        url: uploadedFile.secure_url,
        thumbnailUrl,
        fileName: fileBlob.originalname,
        mimeType: fileBlob.mimetype || '',
        size: fileBlob.size,
        ...(isAudio || isVideo ? { duration } : {}),
        ...(isAudio ? { waveform: parseWaveform(waveform) } : {}),
      },
    ],
  });

  const populatedMessage = sanitizeMessage(
    await Message.findById(message._id).populate('sender', 'name username avatarUrl').lean(),
  );

  const chatUpdatedEvents = [];
  chat.activeMembers.forEach((memberId) => {
    const memberIdStr = memberId.toString();

    if (memberIdStr === senderId.toString()) {
      chat.unreadCounts.set(memberIdStr, 0);
      return;
    }

    const unreadCount = (chat.unreadCounts?.get(memberIdStr) || 0) + 1;
    chat.unreadCounts.set(memberIdStr, unreadCount);

    const chatUpdatedPayload = {
      id: chat.id,
      type: chat.type,
      name: chat.name,
      avatarUrl: chat.avatarUrl,
      lastMessage: populatedMessage,
      lastMessageAt: populatedMessage.createdAt,
      unreadCount,
    };

    if (chat.type === ChatType.PERSONAL) {
      chatUpdatedPayload.name = req.user.name;
      chatUpdatedPayload.avatarUrl = req.user.avatarUrl;
      chatUpdatedPayload.isOnline = onlineUsers.isOnline(senderId.toString());
      chatUpdatedPayload.lastSeenAt = req.user.lastSeenAt;
    }

    chatUpdatedEvents.push({ memberId: memberIdStr, chatUpdatedPayload });
  });

  await chat.save();

  const io = req.app.get('io');
  chatUpdatedEvents.forEach(({ memberId, chatUpdatedPayload }) => {
    io.to(`user:${memberId}`).emit(CHAT_EVENTS.UPDATED, chatUpdatedPayload);
  });
  io.to(`chat:${chatId}`)
    .except(`user:${senderId.toString()}`)
    .emit(MESSAGE_EVENTS.RECEIVED, populatedMessage);

  const responseData = { message: populatedMessage };

  if (newChatCreated) {
    // send new chat details
    const newChat = await Chat.findById(chatId)
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .populate('activeMembers', 'name username avatarUrl lastSeenAt bio email phone username')
      .populate({
        path: 'lastMessage',
        select: 'sender type text attachments createdAt',
        populate: {
          path: 'sender',
          select: 'name username',
        },
      })
      .lean();

    newChat.activeMembers.forEach((mem) => {
      mem.isOnline = onlineUsers.isOnline(mem._id.toString());
    });
    let friend =
      newChat.activeMembers[0]._id.toString() === senderId.toString()
        ? newChat.activeMembers[1]
        : newChat.activeMembers[0];

    newChat.friend = sanitizeUser(friend);
    newChat.name = friend.name;
    newChat.avatarUrl = friend.avatarUrl;

    responseData.newChat = sanitizeChat(newChat);
  }

  try {
    // Send push notification to all other users except sender, so fetch all fids only
    const users = await User.find({ _id: { $in: chat.activeMembers, $ne: senderId } })
      .select('fids')
      .lean();

    // TODO - do we need to send notification to users who are online also or firebase handle itself
    const fids = [...new Set(users.flatMap((usr) => usr.fids))];
    if (fids.length) {
      const notificationData = {
        type: NotificationType.CHAT_MESSAGE,
        title: capitalizeWords(populatedMessage.sender.name),
        body: populatedMessage?.attachments[0]?.fileName ?? 'Sent you a file',
        chatId: populatedMessage.chat.toString(),
        senderId: populatedMessage.sender.id,
        avatarUrl: populatedMessage.sender.avatarUrl,
        messageId: populatedMessage.id,
      };
      if (populatedMessage.type === messageType.IMAGE) {
        notificationData.thumbnailUrl = populatedMessage?.attachments[0]?.url;
      } else if (populatedMessage.type === messageType.VIDEO) {
        notificationData.thumbnailUrl = populatedMessage?.attachments[0]?.thumbnailUrl;
      }
      await sendPushNotificationMulticast(fids, notificationData);
    }
  } catch (error) {
    console.error('Error occured during sending notification', error);
  }

  return res.status(201).json(new ApiResponse(201, responseData, 'File sent successfully'));
});

/**
 * Finds an existing chat for a message send or creates a personal chat for two users.
 *
 * @param {string|undefined} chatId - Existing chat ID, when replying in a known chat.
 * @param {import('mongoose').Types.ObjectId} senderId - Authenticated sender ID.
 * @param {string|undefined} receiverId - Receiver ID used to create/find a personal chat.
 * @param {import('express').Request} req - Express request used for current user context.
 * @returns {Promise<{chat: object, newChatCreated: boolean}>} Chat document and creation flag.
 */
const getOrCreateChat = async (chatId, senderId, receiverId, req) => {
  let newChatCreated = false;
  if (!chatId && !receiverId) {
    throw new Error('Chat id or receiver id is missing');
  }
  if (receiverId === senderId) {
    throw new Error('Cannot send message to yourself');
  }

  /**
   * @type Chat
   */
  let chat;
  if (chatId) {
    // chat document exist
    chat = await Chat.findOne({ _id: chatId, activeMembers: senderId });
  } else {
    // chat is personal type and chat may exist or not
    // it may happen, that chat exist on receiver side but not on sender side
    const activeMembers = [senderId, receiverId].sort();
    chat = await Chat.findOne({
      type: ChatType.PERSONAL,
      personalChatKey: activeMembers.join('_'),
    });

    if (!chat) {
      // no chat exist between both members
      const receiver = await User.findById(receiverId);
      if (!receiver) {
        throw new Error('Receiver not found!');
      }

      chat = await Chat.create({
        type: ChatType.PERSONAL,
        name: receiver.name,
        avatarUrl: receiver.avatarUrl,
        activeMembers,
        members: Chat.createMemberships(activeMembers),
        createdBy: senderId,
      });
    }
    chatId = chat.id;
    newChatCreated = true;

    // join current chat room
    const io = req.app.get('io');
    const socketIds = onlineUsers.getSockets(senderId);
    socketIds?.forEach((socketId) => {
      const socket = io.sockets.sockets.get(socketId);
      socket?.join(`chat:${chatId}`);
    });
  }

  return {
    chat,
    newChatCreated,
  };
};

const parseWaveform = (waveform) => {
  if (!waveform) return [];
  if (Array.isArray(waveform)) return waveform.map(Number).filter(Number.isFinite);

  try {
    const parsed = JSON.parse(waveform);
    return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
  } catch {
    return waveform.split(',').map(Number).filter(Number.isFinite);
  }
};
