import { messaging } from '../config/firebase.js';
import User from '../models/user.model.js';

/**
 * how to send message - messaging functions -
 * send() - send one message to one fid
 * sendEach() - send one message to many fids
 * sendEachForMulticast() - send different message to different fids, each message can have it's own Message object
 */

/**
 *
 * Message object signature -
 * Message
 * ├── notification ← Standard notification shown by the OS/browser
 *     ├── title - title of notification
 *     ├── body - body of notification
 *     ├── imageUrl (optional)
 * ├── data    ← our custom data, it will read as payload in frontend, user don't see this
 * ├── fid     ← device fid, stored in db
 * ├── fids    ← device fids, stored in db, in case of multicast
 * ├── webpush ← notification customization for web only (optional)
 *     ├── notification
 *        ├── icon: "/logo.png", - The main notification icon.
 *        ├── badge: "/badge.png", - A small monochrome icon.
 *        ├── image: "/banner.png", - A large image displayed inside the notification.
 *        ├── tag: "chat-123",
 *        ├── requireInteraction: true - if true, It stays visible until the user dismisses or clicks it., if false, The notification disappears after a few  seconds.
 *        ├── renotify: true - if false replace notification with same tag silently, or replace it and alert the user again
 *        ├── silent: true - if true, No sound or vibration.
 *        ├── vibrate: [200, 100, 200] - vibrate devices if it supports
 * ├── android ← notification customization for Android only (optional) - for android apps
 * └── apns    ← notification customization for Apple only (optional) - for ios apps
 */

/**
 * In client side we are customizing notification by ourselves so we don't have to send notification obj inside Message
 * if we send then there will two notification shown for each single notification
 * one is firebase's default notification and one is our custom notification, so send all things in data obj only, and notification will be empty
 */

const INVALID_FID_ERRORS = new Set(['messaging/installation-id-not-registered']);

/**
 * Sends a Firebase push notification payload to multiple device FIDs.
 *
 * Duplicate FIDs are removed before sending, and any FIDs reported by Firebase
 * as unregistered are removed from user documents.
 *
 * @param {string[]} fids - Firebase installation IDs to notify.
 * @param {Record<string, string>} data - String-only data payload delivered to clients.
 * @returns {Promise<object|undefined>} Firebase multicast response, or undefined when no FIDs exist.
 */
export const sendPushNotificationMulticast = async (fids, data) => {
  if (!fids?.length) return;
  fids = [...new Set(fids)];

  try {
    const res = await messaging.sendEachForMulticast({
      data,
      fids,
    });

    let invalidFids = [];

    if (res.failureCount) {
      res.responses.forEach((firebaseRes, ind) => {
        if (!firebaseRes.success && INVALID_FID_ERRORS.has(firebaseRes.error?.code)) {
          // remove fid from DB
          invalidFids.push(fids[ind]);
        }
      });
    }

    if (invalidFids.length) {
      try {
        await removeInvalidFIDs(invalidFids);
      } catch (error) {
        console.error('Failed to remove invalid FIDs:', err);
      }
    }

    return res;
  } catch (error) {
    console.error('Error occured during sending push notification - ', error);
    throw error;
  }
};

const removeInvalidFIDs = async (invalidFids) => {
  await User.updateMany(
    {
      fids: { $in: invalidFids },
    },
    {
      $pull: {
        fids: { $in: invalidFids },
      },
    },
  );
};
