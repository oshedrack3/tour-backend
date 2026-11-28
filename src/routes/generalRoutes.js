import {
  calculateElo,
  getNotice,
  getPushSubscription,
  savePushSubscription,
  deletePushSubscription,
  getPublishedNotices,
  createNotice,
  updateNotice,
  deleteNotice,
  getNoticeChanges,
  getNoticesByIds,
  getHallOfFame,
  getHallOfFameChanges,
  updateHallOfFame,
  getUserProfile,
  updateUserProfile,
  getRegisteredSquad,
  getPendingSquadChangeRequest,
  getPendingSquadChangeRequests,
  createRegisteredSquad,
  createSquadChangeRequest,
  getSquadChangeEligibility,
  getUserRegisteredSquad,
  reviewSquadChangeRequest,
  getSquadChangeRequest
} from "../storage.js";

import {
  uploadBase64Image,
  deleteCloudinaryImage
} from "../cloudinary.js";
import {
  sendWebPush
} from "../push.js";

import {
  sendPushToUser
} from "../pushNotifications.js";

export async function handleGeneralRequest(
  request,
  env,
  pathname,
  user
) {
  if (
    request.method === "POST" &&
    pathname === "/subscribe"
  ) {
    return await subscribePushRoute(
      request,
      env,
      user
    );
  }
  
  if (
    request.method === "GET" &&
    pathname === "/notification-status"
  ) {
    return await getNotificationStatusRoute(
      env,
      user
    );
  }
  if (
    request.method === "POST" &&
    pathname === "/test"
  ) {
    return await testPushRoute(
      request,
      env,
      user
    );
  }
  if (
    request.method === "GET" &&
    pathname === "/notices/sync"
  ) {
    return await syncNoticesRoute(
      request,
      env,
      user
    );
  }
  if (
    request.method === "GET" &&
    pathname === "/profile"
  ) {
    return await getProfileRoute(
      request,
      env,
      user
    );
  }
  
  if (
    request.method === "GET" &&
    pathname === "/badges"
  ) {
    return await getMyBadgesRoute(
      env,
      user
    );
  }
  
  if (
    request.method === "PUT" &&
    pathname === "/profile"
  ) {
    return await updateProfileRoute(
      request,
      env,
      user
    );
  }
  if (
    request.method === "GET" &&
    pathname === "/hall-of-fame/sync"
  ) {
    return await syncHallOfFameRoute(
      request,
      env,
      user
    );
  }
  if (
    request.method === "GET" &&
    pathname === "/notices"
  ) {
    return await getNoticesRoute(
      env,
      user
    );
  }
  if (
    request.method === "GET" &&
    /^\/notices\/[^/]+$/.test(pathname)
  ) {
    const noticeId =
      pathname.split("/")[2];
    return await getNoticeRoute(
      env,
      noticeId,
      user
    );
  }
  if (
    request.method === "POST" &&
    pathname === "/notices"
  ) {
    return await createNoticeRoute(
      request,
      env,
      user
    );
  }
  if (
    request.method === "PATCH" &&
    pathname === "/hall-of-fame"
  ) {
    return await updateHallOfFameRoute(
      request,
      env,
      user
    );
  }
  if (
    request.method === "PATCH" &&
    /^\/notices\/[^/]+$/.test(pathname)
  ) {
    const noticeId =
      pathname.split("/")[2];
    return await updateNoticeRoute(
      request,
      env,
      noticeId,
      user
    );
  }
  if (
    request.method === "DELETE" &&
    /^\/notices\/[^/]+$/.test(pathname)
  ) {
    const noticeId =
      pathname.split("/")[2];
    return await deleteNoticeRoute(
      env,
      noticeId,
      user
    );
  }
  
  if (
    request.method === "GET" &&
    pathname === "/rankings/global"
  ) {
    return await getGlobalRankingsRoute(
      request,
      env,
      user
    );
  }
  
  const matchThumbnailMatch =
  pathname.match(/^\/matches\/([^/]+)\/thumbnail$/);

if (
  request.method === "GET" &&
  matchThumbnailMatch
) {
  return await getMatchThumbnailRoute(
    env,
    decodeURIComponent(matchThumbnailMatch[1]),
    user
  );
}
  
  if (
    request.method === "GET" &&
    pathname === "/squad"
  ) {
    return await getMySquadRoute(
      env,
      user
    );
  }
  
  if (
    request.method === "POST" &&
    pathname === "/squad"
  ) {
    return await registerSquadRoute(
      request,
      env,
      user
    );
  }
  
  if (
    request.method === "POST" &&
    pathname === "/squad/change-requests"
  ) {
    return await requestSquadChangeRoute(
      request,
      env,
      user
    );
  }
  
  if (
    request.method === "GET" &&
    pathname === "/admin/squad-change-requests"
  ) {
    return await getAdminSquadRequestsRoute(
      env,
      user
    );
  }
  
  if (
    request.method === "PATCH" &&
    /^\/admin\/squad-change-requests\/[^/]+$/.test(pathname)
  ) {
    const requestId =
      pathname.split("/")[3];
    
    return await reviewSquadChangeRoute(
      request,
      env,
      requestId,
      user
    );
  }
  const squadMatch =
    pathname.match(/^\/users\/([^/]+)\/squad$/);
  if (
    request.method === "GET" &&
    squadMatch
  ) {
    return await getUserRegisteredSquadRoute(
      env,
      decodeURIComponent(squadMatch[1])
    );
  }
  
  if (
    request.method === "POST" &&
    pathname === "/admin/ratings/end-season"
  ) {
    return await endSeasonRatingsRoute(
      request,
      env,
      user
    );
  }
  
  if (
    request.method === "POST" &&
    pathname === "/admin/ratings/recalculate-history"
  ) {
    return await recalculateHistoricalRatingsRoute(
      request,
      env,
      user
    );
  }
  return null;
}


async function getNoticesRoute(
  env,
  user
) {
  try {
    const notices =
      await getPublishedNotices(
        env.DB,
        Date.now()
      );
    
    return Response.json({
      success: true,
      notices
    });
    
  } catch (error) {
    console.error(
      "Get notices error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to load notices."
    }, {
      status: 500
    });
  }
}

async function getNoticeRoute(
  env,
  noticeId,
  user
) {
  try {
    const notice =
      await getNotice(
        env.DB,
        noticeId
      );
    
    if (!notice) {
      return Response.json({
        success: false,
        message: "Notice not found."
      }, {
        status: 404
      });
    }
    
    const now =
      Date.now();
    
    if (
      !notice.published ||
      (
        notice.expires_at !== null &&
        Number(notice.expires_at) <= now
      )
    ) {
      return Response.json({
        success: false,
        message: "Notice is no longer available."
      }, {
        status: 404
      });
    }
    
    return Response.json({
      success: true,
      notice
    });
    
  } catch (error) {
    console.error(
      "Get notice error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to load notice."
    }, {
      status: 500
    });
  }
}
async function syncNoticesRoute(
  request,
  env,
  user
) {
  try {
    const url =
      new URL(request.url);
    
    const sinceParam =
      url.searchParams.get("since");
    
    const since =
      sinceParam === null ?
      0 :
      Number(sinceParam);
    
    if (
      !Number.isInteger(since) ||
      since < 0
    ) {
      return Response.json({
        success: false,
        message: "Invalid sync value."
      }, {
        status: 400
      });
    }
    
    const changes =
      await getNoticeChanges(
        env.DB,
        since
      );
    
    if (!changes.length) {
      return Response.json({
        success: true,
        notices: [],
        deleted: [],
        lastChangeId: since
      });
    }
    
    const noticeIds = [
      ...new Set(
        changes
        .filter(
          change =>
          change.action !== "delete"
        )
        .map(
          change =>
          change.notice_id
        )
      )
    ];
    
    const notices =
      await getNoticesByIds(
        env.DB,
        noticeIds
      );
    
    const deleted = [
      ...new Set(
        changes
        .filter(
          change =>
          change.action === "delete"
        )
        .map(
          change =>
          change.notice_id
        )
      )
    ];
    
    const lastChangeId =
      changes[changes.length - 1].id;
    
    return Response.json({
      success: true,
      notices,
      deleted,
      lastChangeId
    });
    
  } catch (error) {
    console.error(
      "Notice sync error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to synchronize notices."
    }, {
      status: 500
    });
  }
}

async function createNoticeRoute(
  request,
  env,
  user
) {
  try {
    if (user.role !== "admin") {
      return Response.json({
        success: false,
        message: "Only admins can create notices."
      }, {
        status: 403
      });
    }
    
    const body =
      await request
      .json()
      .catch(() => ({}));
    
    const {
      title,
      content,
      category,
      images,
      published,
      expiresAt
    } = body;
    
    if (
      !title ||
      !String(title).trim()
    ) {
      return Response.json({
        success: false,
        message: "Notice title is required."
      }, {
        status: 400
      });
    }
    
    if (
      !content ||
      !String(content).trim()
    ) {
      return Response.json({
        success: false,
        message: "Notice content is required."
      }, {
        status: 400
      });
    }
    
    if (
      expiresAt !== null &&
      expiresAt !== undefined &&
      (
        !Number.isFinite(
          Number(expiresAt)
        ) ||
        Number(expiresAt) <=
        Date.now()
      )
    ) {
      return Response.json({
        success: false,
        message: "Expiry date must be in the future."
      }, {
        status: 400
      });
    }
    
    if (
      images !== undefined &&
      !Array.isArray(images)
    ) {
      return Response.json({
        success: false,
        message: "Images must be an array."
      }, {
        status: 400
      });
    }
    
    const noticeId =
      crypto.randomUUID();
    
    const now =
      Date.now();
    
    const uploadedImages = [];
    
    if (Array.isArray(images)) {
      for (
        let i = 0; i < images.length; i++
      ) {
        const image =
          images[i];
        
        if (!image) continue;
        
        const uploaded =
          await uploadBase64Image(
            image,
            "notice-images",
            `${noticeId}_${i + 1}`,
            env
          );
        
        uploadedImages.push({
          url: uploaded.url,
          publicId: uploaded.public_id ||
            uploaded.publicId
        });
      }
    }
    
    const notice = {
      id: noticeId,
      title: String(title).trim(),
      content: String(content).trim(),
      category: category || "general",
      images: uploadedImages,
      published: published !== false,
      expires_at: expiresAt === null ||
        expiresAt === undefined ?
        null : Number(expiresAt),
      created_at: now,
      updated_at: now,
      created_by: user.id
    };
    
    await createNotice(
      env.DB,
      notice
    );
    
    const change =
      await env.DB
      .prepare(`
        SELECT id
        FROM notice_changes
        WHERE notice_id = ?
        AND action = 'create'
        ORDER BY id DESC
        LIMIT 1
      `)
      .bind(noticeId)
      .first();
    
    if (notice.published) {
      const users =
        await env.DB
        .prepare(`
          SELECT id
          FROM users
        `)
        .all();
      
      await Promise.all(
        (users.results || [])
        .map(
          targetUser =>
          sendPushToUser(
            env,
            targetUser.id,
            notice.title,
            notice.content,
            `/notices/${notice.id}`
          )
        )
      );
    }
    
    return Response.json({
      success: true,
      message: "Notice created successfully.",
      notice,
      changeId: change?.id || null
    }, {
      status: 201
    });
    
  } catch (error) {
    console.error(
      "Create notice error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to create notice."
    }, {
      status: 500
    });
  }
}


async function updateNoticeRoute(
  request,
  env,
  noticeId,
  user
) {
  try {
    if (user.role !== "admin") {
      return Response.json({
        success: false,
        message: "Only admins can update notices."
      }, {
        status: 403
      });
    }
    
    const existing =
      await getNotice(
        env.DB,
        noticeId
      );
    
    if (!existing) {
      return Response.json({
        success: false,
        message: "Notice not found."
      }, {
        status: 404
      });
    }
    
    const body =
      await request
      .json()
      .catch(() => ({}));
    
    const title =
      body.title !== undefined ?
      String(body.title).trim() :
      existing.title;
    
    const content =
      body.content !== undefined ?
      String(body.content).trim() :
      existing.content;
    
    const category =
      body.category !== undefined ?
      String(body.category).trim() :
      existing.category;
    
    if (!title) {
      return Response.json({
        success: false,
        message: "Notice title is required."
      }, {
        status: 400
      });
    }
    
    if (!content) {
      return Response.json({
        success: false,
        message: "Notice content is required."
      }, {
        status: 400
      });
    }
    
    let expiresAt =
      existing.expires_at;
    
    if (
      body.expiresAt !== undefined
    ) {
      if (
        body.expiresAt !== null &&
        (
          !Number.isFinite(
            Number(body.expiresAt)
          ) ||
          Number(body.expiresAt) <=
          Date.now()
        )
      ) {
        return Response.json({
          success: false,
          message: "Expiry date must be in the future."
        }, {
          status: 400
        });
      }
      
      expiresAt =
        body.expiresAt === null ?
        null :
        Number(body.expiresAt);
    }
    
    let uploadedImages =
      existing.images || [];
    
    if (
      body.images !== undefined
    ) {
      if (
        !Array.isArray(body.images)
      ) {
        return Response.json({
          success: false,
          message: "Images must be an array."
        }, {
          status: 400
        });
      }
      
      uploadedImages = [];
      
      for (
        let i = 0; i < body.images.length; i++
      ) {
        const image =
          body.images[i];
        
        if (!image) continue;
        
        const uploaded =
          await uploadBase64Image(
            image,
            "notice-images",
            `${noticeId}_${Date.now()}_${i + 1}`,
            env
          );
        
        uploadedImages.push({
          url: uploaded.url,
          publicId: uploaded.public_id ||
            uploaded.publicId
        });
      }
    }
    
    const notice =
      await updateNotice(
        env.DB,
        noticeId,
        {
          title,
          content,
          category,
          images: uploadedImages,
          published: body.published !== undefined ?
            body.published === true : existing.published,
          expires_at: expiresAt,
          updated_at: Date.now()
        }
      );
    
    return Response.json({
      success: true,
      message: "Notice updated successfully.",
      notice
    });
    
  } catch (error) {
    console.error(
      "Update notice error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to update notice."
    }, {
      status: 500
    });
  }
}
async function deleteNoticeRoute(
  env,
  noticeId,
  user
) {
  try {
    if (user.role !== "admin") {
      return Response.json({
        success: false,
        message: "Only admins can delete notices."
      }, {
        status: 403
      });
    }
    
    const existing =
      await getNotice(
        env.DB,
        noticeId
      );
    
    if (!existing) {
      return Response.json({
        success: false,
        message: "Notice not found."
      }, {
        status: 404
      });
    }
    
    const images =
      existing.images || [];
    
    for (const image of images) {
      if (!image?.publicId) {
        continue;
      }
      
      await deleteCloudinaryImage(
        image.publicId,
        env
      );
    }
    
    await deleteNotice(
      env.DB,
      noticeId
    );
    
    return Response.json({
      success: true,
      message: "Notice and its images deleted successfully."
    });
    
  } catch (error) {
    console.error(
      "Delete notice error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to delete notice."
    }, {
      status: 500
    });
  }
}


async function syncHallOfFameRoute(
  request,
  env,
  user
) {
  try {
    const url =
      new URL(request.url);
    
    const sinceParam =
      url.searchParams.get("since");
    
    const since =
      sinceParam === null ?
      0 :
      Number(sinceParam);
    
    if (
      !Number.isInteger(since) ||
      since < 0
    ) {
      return Response.json({
        success: false,
        message: "Invalid sync value."
      }, {
        status: 400
      });
    }
    
    const changes =
      await getHallOfFameChanges(
        env.DB,
        since
      );
    
    if (!changes.length) {
      return Response.json({
        success: true,
        changed: false,
        hallOfFame: null,
        lastChangeId: since
      });
    }
    
    const hallOfFame =
      await getHallOfFame(
        env.DB
      );
    
    const lastChangeId =
      changes[
        changes.length - 1
      ].id;
    
    return Response.json({
      success: true,
      changed: true,
      hallOfFame,
      lastChangeId
    });
    
  } catch (error) {
    console.error(
      "Hall of Fame sync error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to synchronize Hall of Fame."
    }, {
      status: 500
    });
  }
}

async function updateHallOfFameRoute(
  request,
  env,
  user
) {
  try {
    if (user.role !== "admin") {
      return Response.json({
        success: false,
        message: "Only administrators can update the Hall of Fame"
      }, {
        status: 403
      });
    }
    
    const body =
      await request.json();
    
    const {
      categories
    } = body;
    
    if (!Array.isArray(categories)) {
      return Response.json({
        success: false,
        message: "Invalid Hall of Fame categories"
      }, {
        status: 400
      });
    }
    
    for (const category of categories) {
      if (
        !category.id ||
        !category.title ||
        !Array.isArray(category.winners)
      ) {
        return Response.json({
          success: false,
          message: "Invalid Hall of Fame category"
        }, {
          status: 400
        });
      }
      
      for (const winner of category.winners) {
        if (
          !winner.name ||
          typeof winner.wins !== "number" ||
          winner.wins < 0
        ) {
          return Response.json({
            success: false,
            message: "Invalid Hall of Fame winner"
          }, {
            status: 400
          });
        }
      }
    }
    
    const updatedAt =
      Date.now();
    
    const hallOfFame =
      await updateHallOfFame(
        env.DB,
        categories,
        updatedAt
      );
    
    const change =
      await env.DB
      .prepare(`
          SELECT id
          FROM hall_of_fame_changes
          WHERE updated_at = ?
          ORDER BY id DESC
          LIMIT 1
        `)
      .bind(
        updatedAt
      )
      .first();
    
    return Response.json({
      success: true,
      hallOfFame,
      changeId: change?.id || null
    });
    
  } catch (error) {
    console.error(
      "Failed to update Hall of Fame:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to update Hall of Fame"
    }, {
      status: 500
    });
  }
}


async function getProfileRoute(
  request,
  env,
  user
) {
  try {
    const profile =
      await getUserProfile(
        env.DB,
        user.id
      );
    
    if (!profile) {
      return Response.json({
        success: false,
        message: "User not found."
      }, {
        status: 404
      });
    }
    
    return Response.json({
      success: true,
      profile
    });
  } catch (error) {
    console.error(
      "Profile error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to load profile."
    }, {
      status: 500
    });
  }
}


async function updateProfileRoute(
  request,
  env,
  user
) {
  let uploadedPublicId = null;
  let databaseUpdated = false;
  
  try {
    const body = await request.json();
    const image = body.image;
    
    if (
      image !== undefined &&
      image !== null &&
      (
        typeof image !== "string" ||
        !image.startsWith("data:image/")
      )
    ) {
      return Response.json({
        success: false,
        message: "Please provide a valid profile image."
      }, {
        status: 400
      });
    }
    
    const updates = {
      username: body.username,
      phone: body.phone,
      payout_account_name: body.payout_account_name,
      payout_account_number: body.payout_account_number,
      payout_bank_name: body.payout_bank_name
    };
    
    let previousPublicId = null;
    
    if (image) {
      const existing = await env.DB
        .prepare(`
          SELECT profile_pic_public_id
          FROM users
          WHERE id = ?
        `)
        .bind(user.id)
        .first();
      
      if (!existing) {
        return Response.json({
          success: false,
          message: "User not found."
        }, {
          status: 404
        });
      }
      
      previousPublicId =
        existing.profile_pic_public_id || null;
      
      const publicId = `profile-${user.id}`;
      
      const uploaded = await uploadBase64Image(
        image,
        "users/profile",
        publicId,
        env
      );
      
      const uploadedId =
        uploaded?.public_id ||
        uploaded?.publicId;
      
      if (!uploaded?.url || !uploadedId) {
        return Response.json({
          success: false,
          message: "Profile image upload failed."
        }, {
          status: 502
        });
      }
      
      uploadedPublicId = uploadedId;
      
      updates.profile_pic = uploaded.url;
      updates.profile_pic_public_id = uploadedId;
    }
    
    const result = await updateUserProfile(
      env.DB,
      user.id,
      updates
    );
    
    if (!result) {
      return Response.json({
        success: false,
        message: "User not found."
      }, {
        status: 404
      });
    }
    
    if (!result.success) {
      return Response.json({
        success: false,
        message: result.message
      }, {
        status: 400
      });
    }
    
    databaseUpdated = true;
    
    if (
      uploadedPublicId &&
      previousPublicId &&
      previousPublicId !== uploadedPublicId
    ) {
      try {
        await deleteCloudinaryImage(
          previousPublicId,
          env
        );
      } catch (error) {
        console.error(
          "Previous profile image cleanup failed:",
          error
        );
      }
    }
    
    const profile = await getUserProfile(
      env.DB,
      user.id
    );
    
    return Response.json({
      success: true,
      message: "Profile updated successfully.",
      profile
    });
    
  } catch (error) {
    if (uploadedPublicId && !databaseUpdated) {
      try {
        await deleteCloudinaryImage(
          uploadedPublicId,
          env
        );
      } catch (cleanupError) {
        console.error(
          "New profile image cleanup failed:",
          cleanupError
        );
      }
    }
    
    console.error(
      "Update profile error:",
      error
    );
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to update profile."
    }, {
      status: 500
    });
  }
}
async function subscribePushRoute(
  request,
  env,
  user
) {
  try {
    const subscription =
      await request.json();
    
    if (
      !subscription ||
      !subscription.endpoint ||
      !subscription.keys ||
      !subscription.keys.p256dh ||
      !subscription.keys.auth
    ) {
      return Response.json({
        success: false,
        message: "Invalid push subscription."
      }, {
        status: 400
      });
    }
    
    await savePushSubscription(
      env.DB,
      user.id,
      subscription
    );
    
    return Response.json({
      success: true,
      message: "Push subscription saved."
    });
    
  } catch (error) {
    console.error(
      "Push subscription error:",
      error
    );
    
    return Response.json({
      success: false,
      message: "Failed to save push subscription."
    }, {
      status: 500
    });
  }
}

async function getNotificationStatusRoute(
  env,
  user
) {
  try {
    const subscription = await getPushSubscription(
      env.DB,
      user.id
    );
    
    return Response.json({
      success: true,
      enabled: Boolean(subscription),
      endpoint: subscription?.endpoint || null
    });
  } catch (error) {
    console.error(
      "Notification status error:",
      error
    );
    
    return Response.json({
      success: false,
      message: "Unable to check notification status."
    }, {
      status: 500
    });
  }
}
async function testPushRoute(
  request,
  env,
  user
) {
  try {
    const subscription =
      await getPushSubscription(
        env.DB,
        user.id
      );
    
    if (!subscription) {
      return Response.json({
        success: false,
        message: "No push subscription found for this user."
      }, {
        status: 404
      });
    }
    
    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.p256dh,
        auth: subscription.auth
      }
    };
    
    const payload =
      JSON.stringify({
        title: "Test Notification",
        body: "Web push is working!",
        url: "/"
      });
    
    await sendWebPush(
      env,
      pushSubscription,
      payload
    );
    
    return Response.json({
      success: true,
      message: "Test notification sent."
    });
    
  } catch (error) {
    console.error(
      "Push test error:",
      error
    );
    
    if (
      error.statusCode === 404 ||
      error.statusCode === 410
    ) {
      await deletePushSubscription(
        env.DB,
        user.id
      );
    }
    
    return Response.json({
      success: false,
      message: error.message ||
        "Failed to send test notification."
    }, {
      status: 500
    });
  }
}




async function getGlobalRankingsRoute(request, env, user) {
  try {
    const url = new URL(request.url);

    const limitParam = parseInt(url.searchParams.get("limit"), 10);
    const offsetParam = parseInt(url.searchParams.get("offset"), 10);

    const limit = Math.min(
      Math.max(limitParam || 100, 1),
      100
    );

    const offset = Math.max(
      Number.isNaN(offsetParam) ? 0 : offsetParam,
      0
    );

    const result = await env.DB
      .prepare(`
        WITH all_stats AS (
          SELECT
            user_id,
            played,
            wins,
            draws,
            losses,
            gf,
            ga
          FROM tournament_players
          WHERE status = 'accepted'

          UNION ALL

          SELECT
            user_id,
            played,
            wins,
            draws,
            losses,
            gf,
            ga
          FROM tournament_player_knockout
        ),
        career AS (
          SELECT
            user_id,
            SUM(played) AS played,
            SUM(wins) AS wins,
            SUM(draws) AS draws,
            SUM(losses) AS losses,
            SUM(gf) AS goals_for,
            SUM(ga) AS goals_against
          FROM all_stats
          GROUP BY user_id
        )
        SELECT
          u.id,
          u.username,
          u.profile_pic,
          u.rating,
          u.highest_rating,
          u.highest_rank,
          COALESCE(u.trophies_won, 0) AS trophies_won,
          COALESCE(c.played, 0) AS played,
          COALESCE(c.wins, 0) AS wins,
          COALESCE(c.draws, 0) AS draws,
          COALESCE(c.losses, 0) AS losses,
          COALESCE(c.goals_for, 0) AS goals_for,
          COALESCE(c.goals_against, 0) AS goals_against,
          COALESCE(c.goals_for, 0)
            - COALESCE(c.goals_against, 0) AS goal_difference,
          ROUND(
            100.0 * COALESCE(c.wins, 0)
            / NULLIF(c.played, 0),
            2
          ) AS win_percentage
        FROM users u
        LEFT JOIN career c
          ON c.user_id = u.id
        WHERE u.is_test_account = 0
        ORDER BY
          u.rating DESC,
          COALESCE(c.wins, 0) DESC,
          (
            COALESCE(c.goals_for, 0)
            - COALESCE(c.goals_against, 0)
          ) DESC,
          COALESCE(c.goals_for, 0) DESC,
          u.username COLLATE NOCASE ASC
        LIMIT ? OFFSET ?
      `)
      .bind(limit + 1, offset)
      .all();

    const rows = result.results || [];
    const hasMore = rows.length > limit;
    const rankings = rows.slice(0, limit);

    return Response.json({
      success: true,
      rankings,
      hasMore
    });

  } catch (error) {
    console.error("Global rankings error:", error);

    return Response.json({
      success: false,
      message: error.message || "Failed to load global rankings."
    }, {
      status: 500
    });
  }
}


async function getMySquadRoute(env, user) {
  try {
    if (!user) {
      return Response.json({
        success: false,
        message: "Please log in to continue."
      }, {
        status: 401
      });
    }
    
    const squad = await getRegisteredSquad(
      env.DB,
      user.id
    );
    
    const pendingRequest =
      await getPendingSquadChangeRequest(
        env.DB,
        user.id
      );
    
    const eligibility =
      squad ?
      await getSquadChangeEligibility(
        env.DB,
        user.id
      ) :
      null;
    
    return Response.json({
      success: true,
      squad,
      pendingRequest,
      eligibility
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Unable to retrieve your squad."
    }, {
      status: 500
    });
  }
}

async function registerSquadRoute(
  request,
  env,
  user
) {
  try {
    if (!user) {
      return Response.json({
        success: false,
        message: "Please log in to continue."
      }, {
        status: 401
      });
    }
    
    const existingSquad =
      await getRegisteredSquad(
        env.DB,
        user.id
      );
    
    if (existingSquad) {
      return Response.json({
        success: false,
        message: "You already have a registered squad. Submit a change request instead."
      }, {
        status: 409
      });
    }
    
    const body = await request.json();
    const image = body.image;
    
    if (
      typeof image !== "string" ||
      !image.startsWith("data:image/")
    ) {
      return Response.json({
        success: false,
        message: "Please provide a valid squad image."
      }, {
        status: 400
      });
    }
    
    const uploaded =
      await uploadBase64Image(
        image,
        "gesl/squads",
        `squad-${user.id}-${crypto.randomUUID()}`,
        env
      );
    
    if (
      !uploaded?.url ||
      !(uploaded.public_id || uploaded.publicId)
    ) {
      return Response.json({
        success: false,
        message: "Squad image upload failed."
      }, {
        status: 502
      });
    }
    
    const squad = await createRegisteredSquad(
      env.DB,
      {
        id: crypto.randomUUID(),
        user_id: user.id,
        image_url: uploaded.url,
        image_public_id: uploaded.public_id || uploaded.publicId
      }
    );
    
    return Response.json({
      success: true,
      message: "Your squad has been registered successfully.",
      squad
    }, {
      status: 201
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Unable to register your squad."
    }, {
      status: 500
    });
  }
}

async function requestSquadChangeRoute(
  request,
  env,
  user
) {
  try {
    if (!user) {
      return Response.json({
        success: false,
        message: "Please log in to continue."
      }, {
        status: 401
      });
    }
    
    const squad = await getRegisteredSquad(
      env.DB,
      user.id
    );
    
    if (!squad) {
      return Response.json({
        success: false,
        message: "Register your squad before requesting a change."
      }, {
        status: 400
      });
    }
    
    const eligibility =
      await getSquadChangeEligibility(
        env.DB,
        user.id
      );
    
    if (!eligibility.eligible) {
      const messages = {
        pending_request: "You already have a pending squad change request.",
        cooldown: "You can change your squad once every 7 days.",
        no_registered_squad: "Register your squad before requesting a change."
      };
      
      return Response.json({
        success: false,
        message: messages[eligibility.reason] ||
          "You are not eligible to change your squad.",
        eligibility
      }, {
        status: 409
      });
    }
    
    const body = await request.json();
    const image = body.image;
    
    if (
      typeof image !== "string" ||
      !image.startsWith("data:image/")
    ) {
      return Response.json({
        success: false,
        message: "Please provide a valid squad image."
      }, {
        status: 400
      });
    }
    
    const uploaded =
      await uploadBase64Image(
        image,
        "gesl/squad-change-requests",
        `squad-change-${user.id}-${crypto.randomUUID()}`,
        env
      );
    
    if (
      !uploaded?.url ||
      !(uploaded.public_id || uploaded.publicId)
    ) {
      return Response.json({
        success: false,
        message: "Squad image upload failed."
      }, {
        status: 502
      });
    }
    
    const changeRequest =
      await createSquadChangeRequest(
        env.DB,
        {
          id: crypto.randomUUID(),
          user_id: user.id,
          image_url: uploaded.url,
          image_public_id: uploaded.public_id || uploaded.publicId
        }
      );
    
    const previousRejected =
      await env.DB.prepare(`
        SELECT image_public_id
        FROM squad_change_requests
        WHERE user_id = ?
          AND status = 'rejected'
      `).bind(user.id).all();
    
    for (const previous of previousRejected.results || []) {
      if (!previous.image_public_id) continue;
      
      try {
        await deleteCloudinaryImage(
          previous.image_public_id,
          env
        );
      } catch (error) {
        console.error(
          "Rejected squad image cleanup failed:",
          error
        );
      }
    }
    
    return Response.json({
      success: true,
      message: "Your squad change request has been submitted for admin review.",
      request: changeRequest
    }, {
      status: 201
    });
    
  } catch (error) {
    console.error(
      "Squad change request error:",
      error
    );
    
    return Response.json({
      success: false,
      message: "Unable to submit your squad change request."
    }, {
      status: 500
    });
  }
}

async function getAdminSquadRequestsRoute(
  env,
  user
) {
  try {
    if (!user || user.role !== "admin") {
      return Response.json({
        success: false,
        message: "You are not authorized to perform this action."
      }, {
        status: 403
      });
    }
    
    const requests =
      await getPendingSquadChangeRequests(
        env.DB
      );
    
    return Response.json({
      success: true,
      requests
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Unable to retrieve squad change requests."
    }, {
      status: 500
    });
  }
}

async function reviewSquadChangeRoute(
  request,
  env,
  requestId,
  user
) {
  try {
    if (!user || user.role !== "admin") {
      return Response.json({
        success: false,
        message: "You are not authorized to perform this action."
      }, {
        status: 403
      });
    }
    
    const body = await request.json();
    
    const decision = body.decision;
    const rejectionReason =
      typeof body.rejection_reason === "string" ?
      body.rejection_reason.trim() :
      null;
    
    if (
      decision !== "approve" &&
      decision !== "reject"
    ) {
      return Response.json({
        success: false,
        message: "Decision must be either approve or reject."
      }, {
        status: 400
      });
    }
    
    if (
      decision === "reject" &&
      rejectionReason &&
      rejectionReason.length > 1000
    ) {
      return Response.json({
        success: false,
        message: "The rejection reason cannot exceed 1000 characters."
      }, {
        status: 400
      });
    }
    
    const changeRequest =
      await getSquadChangeRequest(
        env.DB,
        requestId
      );
    
    if (!changeRequest) {
      return Response.json({
        success: false,
        message: "Squad change request not found."
      }, {
        status: 404
      });
    }
    
    if (changeRequest.status !== "pending") {
      return Response.json({
        success: false,
        message: "This squad change request has already been reviewed."
      }, {
        status: 409
      });
    }
    
    const registeredSquad =
      await getRegisteredSquad(
        env.DB,
        changeRequest.user_id
      );
    
    if (!registeredSquad) {
      return Response.json({
        success: false,
        message: "The user has no registered squad to update."
      }, {
        status: 409
      });
    }
    
    const result =
      await reviewSquadChangeRequest(
        env.DB,
        requestId,
        user.id,
        decision,
        rejectionReason
      );
    
    if (!result?.success) {
      return Response.json({
        success: false,
        message: result?.message ||
          "Unable to review this squad change request."
      }, {
        status: 409
      });
    }
    
    if (
      decision === "approve" &&
      registeredSquad.image_public_id &&
      registeredSquad.image_public_id !==
      changeRequest.image_public_id
    ) {
      try {
        await deleteCloudinaryImage(
          registeredSquad.image_public_id,
          env
        );
      } catch (error) {}
    }
    
    return Response.json({
      success: true,
      message: decision === "approve" ?
        "Squad change approved successfully." : "Squad change request rejected successfully."
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Unable to review the squad change request."
    }, {
      status: 500
    });
  }
}

async function getUserRegisteredSquadRoute(
  env,
  userId
) {
  try {
    const squad =
      await getUserRegisteredSquad(
        env.DB,
        userId
      );
    if (!squad) {
      return Response.json({
        success: false,
        message: "This player has no registered squad."
      }, {
        status: 404
      });
    }
    return Response.json({
      success: true,
      squad
    });
  } catch (error) {
    return Response.json({
      success: false,
      message: "Unable to retrieve this player's squad."
    }, {
      status: 500
    });
  }
}



async function recalculateHistoricalRatingsRoute(
  request,
  env,
  user
) {
  if (request.method !== "POST") {
    return Response.json({
      success: false,
      message: "Method not allowed."
    }, {
      status: 405
    });
  }
  if (user?.role !== "admin") {
    return Response.json({
      success: false,
      message: "Admin access required."
    }, {
      status: 403
    });
  }
  const runId = "historical_elo_active_v2";
  const testingTournamentId = "165ec173-5226-4505-8e75-d54dfdaa5903";
  let step = "check_existing_run";
  try {
    const existingRun = await env.DB
      .prepare(`
        SELECT id, status
        FROM rating_recalculation_runs
        WHERE id = ?
      `)
      .bind(runId)
      .first();
    if (existingRun) {
      return Response.json({
        success: false,
        message: "This recalculation has already been started. Check its status before attempting another run.",
        status: existingRun.status
      }, {
        status: 409
      });
    }
    step = "load_users";
    const usersResult = await env.DB
      .prepare(`
        SELECT id, is_test_account
        FROM users
      `)
      .all();
    const ratings = new Map();
    const testAccounts = new Set();
    for (const player of usersResult.results || []) {
      ratings.set(player.id, 1500);
      if (Number(player.is_test_account) === 1) {
        testAccounts.add(player.id);
      }
    }
    step = "load_active_tournaments";
    const tournamentsResult = await env.DB
      .prepare(`
        SELECT id
        FROM tournaments
        WHERE season_status = 'active'
          AND id != ?
      `)
      .bind(testingTournamentId)
      .all();
    const activeTournamentIds = new Set(
      (tournamentsResult.results || []).map(
        tournament => tournament.id
      )
    );
    step = "load_active_matches";
    const matchesResult = await env.DB
      .prepare(`
        SELECT
          m.id,
          m.tournament_id,
          m.home_team_id,
          m.away_team_id,
          m.home_score,
          m.away_score,
          m.played_at,
          m.created_at,
          hp.user_id AS home_user_id,
          ap.user_id AS away_user_id
        FROM matches m
        JOIN tournaments t
          ON t.id = m.tournament_id
        LEFT JOIN (
          SELECT
            tournament_id,
            team_id,
            MIN(user_id) AS user_id
          FROM tournament_players
          WHERE status = 'accepted'
          GROUP BY tournament_id, team_id
          HAVING COUNT(DISTINCT user_id) = 1
        ) hp
          ON hp.tournament_id = m.tournament_id
          AND hp.team_id = m.home_team_id
        LEFT JOIN (
          SELECT
            tournament_id,
            team_id,
            MIN(user_id) AS user_id
          FROM tournament_players
          WHERE status = 'accepted'
          GROUP BY tournament_id, team_id
          HAVING COUNT(DISTINCT user_id) = 1
        ) ap
          ON ap.tournament_id = m.tournament_id
          AND ap.team_id = m.away_team_id
        WHERE m.played = 1
          AND t.season_status = 'active'
          AND t.id != ?
        ORDER BY
          COALESCE(m.played_at, m.created_at) ASC,
          m.created_at ASC,
          m.id ASC
      `)
      .bind(testingTournamentId)
      .all();
    const matches = matchesResult.results || [];
    const matchChanges = [];
    let matchesProcessed = 0;
    let matchesSkipped = 0;
    step = "calculate_ratings";
    for (const match of matches) {
      const homeId = match.home_user_id;
      const awayId = match.away_user_id;
      const valid =
        activeTournamentIds.has(match.tournament_id) &&
        homeId &&
        awayId &&
        homeId !== awayId &&
        ratings.has(homeId) &&
        ratings.has(awayId) &&
        !testAccounts.has(homeId) &&
        !testAccounts.has(awayId) &&
        match.home_score !== null &&
        match.home_score !== undefined &&
        match.away_score !== null &&
        match.away_score !== undefined &&
        Number.isFinite(Number(match.home_score)) &&
        Number.isFinite(Number(match.away_score)) &&
        Number(match.home_score) >= 0 &&
        Number(match.away_score) >= 0;
      if (!valid) {
        matchesSkipped++;
        continue;
      }
      const homeRating = ratings.get(homeId);
      const awayRating = ratings.get(awayId);
      const elo = calculateElo(
        homeRating,
        awayRating,
        Number(match.home_score),
        Number(match.away_score)
      );
      ratings.set(
        homeId,
        homeRating + elo.homeChange
      );
      ratings.set(
        awayId,
        awayRating + elo.awayChange
      );
      matchChanges.push({
        id: match.id,
        homeChange: elo.homeChange,
        awayChange: elo.awayChange
      });
      matchesProcessed++;
    }
    step = "register_recalculation";
    const insertRun = await env.DB
      .prepare(`
        INSERT OR IGNORE INTO rating_recalculation_runs (
          id,
          status,
          started_at
        )
        VALUES (?, 'running', ?)
      `)
      .bind(runId, Date.now())
      .run();
    if (
      !insertRun.meta ||
      insertRun.meta.changes !== 1
    ) {
      return Response.json({
        success: false,
        message: "Another recalculation has already started. Check its status."
      }, {
        status: 409
      });
    }
    step = "prepare_database_updates";
    const statements = [];
    for (const [userId, rating] of ratings) {
      statements.push(
        env.DB
        .prepare(`
            UPDATE users
            SET rating = ?
            WHERE id = ?
          `)
        .bind(rating, userId)
      );
    }
    for (const match of matchChanges) {
      statements.push(
        env.DB
        .prepare(`
            UPDATE matches
            SET
              home_rating_change = ?,
              away_rating_change = ?
            WHERE id = ?
              AND played = 1
              AND tournament_id IN (
                SELECT id
                FROM tournaments
                WHERE season_status = 'active'
                  AND id != ?
              )
          `)
        .bind(
          match.homeChange,
          match.awayChange,
          match.id,
          testingTournamentId
        )
      );
    }
    step = "write_database_batches";
    for (
      let i = 0; i < statements.length; i += 50
    ) {
      await env.DB.batch(
        statements.slice(i, i + 50)
      );
    }
    step = "mark_completed";
    await env.DB
      .prepare(`
        UPDATE rating_recalculation_runs
        SET
          status = 'completed',
          completed_at = ?,
          matches_processed = ?,
          matches_skipped = ?,
          users_updated = ?
        WHERE id = ?
          AND status = 'running'
      `)
      .bind(
        Date.now(),
        matchesProcessed,
        matchesSkipped,
        ratings.size,
        runId
      )
      .run();
    return Response.json({
      success: true,
      message: "Active tournament rating recalculation completed.",
      initialRating: 1500,
      kFactor: 32,
      excludedTournamentId: testingTournamentId,
      usersUpdated: ratings.size,
      matchesProcessed,
      matchesSkipped
    });
  } catch (error) {
    console.error(
      "Historical rating recalculation error:",
      step,
      error
    );
    try {
      await env.DB
        .prepare(`
          UPDATE rating_recalculation_runs
          SET status = 'failed'
          WHERE id = ?
            AND status = 'running'
        `)
        .bind(runId)
        .run();
    } catch (ignored) {}
    return Response.json({
      success: false,
      step,
      errorName: error.name || "Error",
      message: error.message || String(error)
    }, {
      status: 500
    });
  }
}



async function endSeasonRatingsRoute(
  request,
  env,
  user
) {
  if (request.method !== "POST") {
    return Response.json({
      success: false,
      message: "Method not allowed."
    }, {
      status: 405
    });
  }

  if (user?.role !== "admin") {
    return Response.json({
      success: false,
      message: "Admin access required."
    }, {
      status: 403
    });
  }

  let seasonKey;
  let registered = false;
  let step = "validate_request";

  try {
    const body = await request.json();

    seasonKey = String(
      body.seasonKey || ""
    ).trim();

    if (!seasonKey || seasonKey.length > 100) {
      return Response.json({
        success: false,
        message: "A valid seasonKey is required."
      }, {
        status: 400
      });
    }

    step = "check_main_league_completion";

    const mainLeague = await env.DB
      .prepare(`
        SELECT
          id,
          name,
          season,
          season_status
        FROM tournaments
        WHERE admin_uid = ?
          AND competition_id = ?
          AND season = ?
        LIMIT 1
      `)
      .bind(
        user.id,
        "724ec974-f388-47f3-b288-7cdd6bdbd715",
        seasonKey
      )
      .first();

    if (!mainLeague) {
      return Response.json({
        success: false,
        message: "No main league tournament was found for this season.",
        seasonKey
      }, {
        status: 404
      });
    }

    if (mainLeague.season_status !== "completed") {
      return Response.json({
        success: false,
        message: "The season cannot end until its main league tournament has been completed.",
        tournament: {
          id: mainLeague.id,
          name: mainLeague.name,
          season: mainLeague.season,
          status: mainLeague.season_status
        }
      }, {
        status: 409
      });
    }

    step = "check_existing_reset";

    const existing = await env.DB
      .prepare(`
        SELECT
          season_key,
          status
        FROM rating_season_resets
        WHERE season_key = ?
      `)
      .bind(seasonKey)
      .first();

    if (
      existing &&
      existing.status !== "failed"
    ) {
      return Response.json({
        success: false,
        message: existing.status === "completed" ?
          "This season has already been processed." :
          "This season-ending operation is already running.",
        seasonKey,
        status: existing.status
      }, {
        status: 409
      });
    }

    step = "register_reset";

    if (existing?.status === "failed") {
      const retry = await env.DB
        .prepare(`
          UPDATE rating_season_resets
          SET
            status = 'running',
            started_at = ?,
            completed_at = NULL,
            users_updated = NULL
          WHERE season_key = ?
            AND status = 'failed'
        `)
        .bind(
          Date.now(),
          seasonKey
        )
        .run();

      if (retry.meta?.changes !== 1) {
        return Response.json({
          success: false,
          message: "The season-ending operation has already been claimed. Check its status."
        }, {
          status: 409
        });
      }
    } else {
      const inserted = await env.DB
        .prepare(`
          INSERT OR IGNORE INTO rating_season_resets (
            season_key,
            status,
            started_at
          )
          VALUES (?, 'running', ?)
        `)
        .bind(
          seasonKey,
          Date.now()
        )
        .run();

      if (inserted.meta?.changes !== 1) {
        return Response.json({
          success: false,
          message: "This season-ending operation has already been started."
        }, {
          status: 409
        });
      }
    }

    registered = true;

    step = "save_highest_ratings";

    const saveHighestRatings = env.DB
      .prepare(`
        UPDATE users
        SET highest_rating = rating
        WHERE rating > COALESCE(highest_rating, 1500)
      `);

    step = "save_highest_ranks";

    const saveHighestRanks = env.DB
      .prepare(`
        WITH ranked_users AS (
          SELECT
            id,
            RANK() OVER (
              ORDER BY rating DESC
            ) AS current_rank
          FROM users
          WHERE is_test_account = 0
        )
        UPDATE users
        SET highest_rank = (
          SELECT current_rank
          FROM ranked_users
          WHERE ranked_users.id = users.id
        )
        WHERE is_test_account = 0
          AND (
            highest_rank IS NULL
            OR highest_rank <= 0
            OR (
              SELECT current_rank
              FROM ranked_users
              WHERE ranked_users.id = users.id
            ) < highest_rank
          )
      `);

    step = "reset_current_ratings";

    const resetCurrentRatings = env.DB
      .prepare(`
        UPDATE users
        SET rating = 1500
      `);

    step = "apply_season_end_updates";

    await env.DB.batch([
      saveHighestRatings,
      saveHighestRanks,
      resetCurrentRatings
    ]);

    step = "mark_completed";

    const completed = await env.DB
      .prepare(`
        UPDATE rating_season_resets
        SET
          status = 'completed',
          completed_at = ?,
          users_updated = (
            SELECT COUNT(*)
            FROM users
          )
        WHERE season_key = ?
          AND status = 'running'
      `)
      .bind(
        Date.now(),
        seasonKey
      )
      .run();

    if (completed.meta?.changes !== 1) {
      throw new Error(
        "Ratings were reset, but the season reset could not be marked completed."
      );
    }

    const usersUpdated = await env.DB
      .prepare(`
        SELECT COUNT(*) AS total
        FROM users
      `)
      .first();

    return Response.json({
      success: true,
      message: "Season ended successfully. Higher ratings and improved career-best ranks were saved, and current ratings were reset to 1500.",
      seasonKey,
      initialRating: 1500,
      usersUpdated: usersUpdated.total,
      ratingsReset: true
    });

  } catch (error) {
    console.error(
      "Season-ending rating reset error:",
      step,
      error
    );

    if (registered && seasonKey) {
      try {
        await env.DB
          .prepare(`
            UPDATE rating_season_resets
            SET status = 'failed'
            WHERE season_key = ?
              AND status = 'running'
          `)
          .bind(seasonKey)
          .run();
      } catch (ignored) {}
    }

    return Response.json({
      success: false,
      step,
      message: error.message ||
        "Failed to process season ending."
    }, {
      status: 500
    });
  }
}


export const BADGE_DEFINITIONS = [
{
  id: "first_victory",
  name: "First Victory",
  description: "Win your first official match.",
  icon: "🏆",
  tier: "bronze"
},
{
  id: "warrior",
  name: "Warrior",
  description: "Complete 25 official matches.",
  icon: "⚔️",
  tier: "bronze"
},
{
  id: "centurion",
  name: "Centurion",
  description: "Complete 100 official matches.",
  icon: "🛡️",
  tier: "silver"
},
{
  id: "first_trophy",
  name: "Trophy Hunter",
  description: "Win your first eligible official trophy.",
  icon: "🥇",
  tier: "silver"
},
{
  id: "winning_streak_10",
  name: "Unstoppable",
  description: "Win 10 official matches in a row.",
  icon: "🔥",
  tier: "gold"
},
{
  id: "league_champion",
  name: "League Champion",
  description: "Win the Galatico league.",
  icon: "🥇",
  tier: "gold"
},
{
  id: "league_cup_champion",
  name: "League Cup Winner",
  description: "Win the Galatico League Cup.",
  icon: "🏆",
  tier: "gold"
},
{
  id: "multiple_trophies",
  name: "Serial Winner",
  description: "Win 3 eligible official trophies.",
  icon: "🏆",
  tier: "gold"
},
{
  id: "match_legend",
  name: "Match Legend",
  description: "Complete 250 official matches.",
  icon: "👑",
  tier: "gold"
},
{
  id: "goals_100_tournament",
  name: "Goal Machine",
  description: "Score 100 goals in a single tournament.",
  icon: "⚽",
  tier: "gold"
},
{
  id: "world_cup_champion",
  name: "World Cup Champion",
  description: "Win the Galatico World Cup.",
  icon: "🌍",
  tier: "special"
},
{
  id: "champions_league_champion",
  name: "Champions League Champion",
  description: "Win the Galatico Champions League.",
  icon: "👑",
  tier: "special"
},
{
  id: "winning_streak_30",
  name: "Invincible Force",
  description: "Win 30 official matches in a row.",
  icon: "💥",
  tier: "special"
},
{
  id: "career_goals_500",
  name: "Legendary Scorer",
  description: "Score 500 career goals.",
  icon: "🎯",
  tier: "special"
},
{
  id: "league_undefeated",
  name: "Invincible Champion",
  description: "Win the league without losing a match.",
  icon: "🛡️",
  tier: "special"
},
{
  id: "ucl_undefeated",
  name: "Champions League Invincible",
  description: "Win the Champions League without losing a match.",
  icon: "💎",
  tier: "special"
},
{
  id: "elite_player",
  name: "Elite Player",
  description: "Reach a rating of 1800.",
  icon: "💎",
  tier: "special"
},
{
  id: "galatico_elite",
  name: "Galatico Elite",
  description: "Reach a rating of 2000.",
  icon: "🌟",
  tier: "special"
}];

export async function awardEligibleBadges(
  db,
  tournamentId,
  homeTeamId,
  awayTeamId,
  matchType,
  matchId,
  winnerTeamId
) {
  if (
    String(matchType).toLowerCase() === "friendly"
  ) {
    return [];
  }
  
  const participantResult = await db.prepare(`
    SELECT
      tp.team_id,
      tp.user_id,
      COALESCE(u.rating, 0) AS rating
    FROM tournament_players tp
    INNER JOIN users u
      ON u.id = tp.user_id
    WHERE tp.tournament_id = ?
      AND tp.team_id IN (?, ?)
      AND tp.status = 'accepted'
  `).bind(
    tournamentId,
    homeTeamId,
    awayTeamId
  ).all();
  
  const players = participantResult.results || [];
  
  if (!players.length) {
    return [];
  }
  
  const userIds = [
    ...new Set(players.map(player => player.user_id))
  ];
  
  const placeholders = userIds.map(() => "?").join(", ");
  
  const earnedResult = await db.prepare(`
    SELECT
      user_id,
      badge_id
    FROM user_badges
    WHERE user_id IN (${placeholders})
  `).bind(...userIds).all();
  
  const earnedBadges = new Map();
  
  for (const row of earnedResult.results || []) {
    if (!earnedBadges.has(row.user_id)) {
      earnedBadges.set(row.user_id, new Set());
    }
    
    earnedBadges.get(row.user_id).add(row.badge_id);
  }
  
  const hasBadge = (userId, badgeId) => {
    return earnedBadges.get(userId)?.has(badgeId) || false;
  };
  
  const awarded = [];
  
  async function awardBadge(userId, badgeId) {
    if (hasBadge(userId, badgeId)) {
      return;
    }
    
    const badge = BADGE_DEFINITIONS.find(
      item => item.id === badgeId
    );
    
    if (!badge) {
      return;
    }
    
    const result = await db.prepare(`
      INSERT OR IGNORE INTO user_badges (
        id,
        user_id,
        badge_id,
        earned_at
      )
      VALUES (?, ?, ?, ?)
    `).bind(
      crypto.randomUUID(),
      userId,
      badgeId,
      Date.now()
    ).run();
    
    if (result.meta?.changes > 0) {
      if (!earnedBadges.has(userId)) {
        earnedBadges.set(userId, new Set());
      }
      
      earnedBadges.get(userId).add(badgeId);
      
      awarded.push({
        user_id: userId,
        ...badge
      });
    }
  }
  
  const careerBadgeIds = [
    "warrior",
    "centurion",
    "match_legend"
  ];
  
  const playersNeedingCareerStats = players.filter(
    player =>
    careerBadgeIds.some(
      badgeId => !hasBadge(player.user_id, badgeId)
    )
  );
  
  const careerStats = new Map();
  
  if (playersNeedingCareerStats.length) {
    const careerUserIds = [
      ...new Set(
        playersNeedingCareerStats.map(
          player => player.user_id
        )
      )
    ];
    
    const careerPlaceholders = careerUserIds
      .map(() => "?")
      .join(", ");
    
    const careerResult = await db.prepare(`
      WITH all_stats AS (
        SELECT
          user_id,
          played
        FROM tournament_players
        WHERE status = 'accepted'
          AND user_id IN (${careerPlaceholders})

        UNION ALL

        SELECT
          user_id,
          played
        FROM tournament_player_knockout
        WHERE user_id IN (${careerPlaceholders})
      ),
      career AS (
        SELECT
          user_id,
          SUM(played) AS played
        FROM all_stats
        GROUP BY user_id
      )
      SELECT
        user_id,
        COALESCE(played, 0) AS played
      FROM career
    `).bind(
      ...careerUserIds,
      ...careerUserIds
    ).all();
    
    for (const row of careerResult.results || []) {
      careerStats.set(
        row.user_id,
        Number(row.played) || 0
      );
    }
  }
  
  for (const player of players) {
    const userId = player.user_id;
    
    if (
      winnerTeamId &&
      String(player.team_id) === String(winnerTeamId)
    ) {
      await awardBadge(userId, "first_victory");
    }
    
    if (
      !hasBadge(userId, "elite_player") &&
      Number(player.rating) >= 1800
    ) {
      await awardBadge(userId, "elite_player");
    }
    
    if (
      !hasBadge(userId, "galatico_elite") &&
      Number(player.rating) >= 2000
    ) {
      await awardBadge(userId, "galatico_elite");
    }
    
    const needsCareerStats = careerBadgeIds.some(
      badgeId => !hasBadge(userId, badgeId)
    );
    
    if (needsCareerStats) {
      const played = careerStats.get(userId) || 0;
      
      if (
        played >= 25 &&
        !hasBadge(userId, "warrior")
      ) {
        await awardBadge(userId, "warrior");
      }
      
      if (
        played >= 100 &&
        !hasBadge(userId, "centurion")
      ) {
        await awardBadge(userId, "centurion");
      }
      
      if (
        played >= 250 &&
        !hasBadge(userId, "match_legend")
      ) {
        await awardBadge(userId, "match_legend");
      }
    }
    
    const needs10WinStreak = !hasBadge(userId, "winning_streak_10");
    
    const needs30WinStreak = !hasBadge(userId, "winning_streak_30");
    
    const isCurrentWinner =
      winnerTeamId &&
      String(player.team_id) === String(winnerTeamId);
    
    if (
      !isCurrentWinner ||
      (!needs10WinStreak && !needs30WinStreak) ||
      !matchId
    ) {
      continue;
    }
    
    const historyResult = await db.prepare(`
      SELECT
        m.id,
        m.winner_team_id,
        tp.team_id AS player_team_id,
        m.played_at,
        m.created_at
      FROM matches m
      INNER JOIN tournament_players tp
        ON tp.tournament_id = m.tournament_id
        AND tp.team_id = m.home_team_id
      WHERE tp.user_id = ?
        AND m.played = 1
        AND LOWER(m.match_type) != 'friendly'
        AND m.id != ?

      UNION ALL

      SELECT
        m.id,
        m.winner_team_id,
        tp.team_id AS player_team_id,
        m.played_at,
        m.created_at
      FROM matches m
      INNER JOIN tournament_players tp
        ON tp.tournament_id = m.tournament_id
        AND tp.team_id = m.away_team_id
      WHERE tp.user_id = ?
        AND m.played = 1
        AND LOWER(m.match_type) != 'friendly'
        AND m.id != ?

      ORDER BY played_at DESC, created_at DESC
    `).bind(
      userId,
      matchId,
      userId,
      matchId
    ).all();
    
    let streak = 1;
    
    for (const previousMatch of historyResult.results || []) {
      if (
        String(previousMatch.winner_team_id) !==
        String(previousMatch.player_team_id)
      ) {
        break;
      }
      
      streak++;
      
      if (
        streak >= 10 &&
        needs10WinStreak
      ) {
        await awardBadge(
          userId,
          "winning_streak_10"
        );
      }
      
      if (
        streak >= 30 &&
        needs30WinStreak
      ) {
        await awardBadge(
          userId,
          "winning_streak_30"
        );
      }
      
      if (
        (!needs10WinStreak || streak >= 10) &&
        (!needs30WinStreak || streak >= 30)
      ) {
        break;
      }
    }
    
    if (
      streak >= 10 &&
      needs10WinStreak
    ) {
      await awardBadge(
        userId,
        "winning_streak_10"
      );
    }
    
    if (
      streak >= 30 &&
      needs30WinStreak
    ) {
      await awardBadge(
        userId,
        "winning_streak_30"
      );
    }
  }
  
  return awarded;
}

async function getMyBadgesRoute(env, user) {
  try {
    const result = await env.DB
      .prepare(`
        SELECT
          badge_id,
          earned_at
        FROM user_badges
        WHERE user_id = ?
        ORDER BY earned_at DESC
      `)
      .bind(user.id)
      .all();
    
    const badgeMap = new Map(
      BADGE_DEFINITIONS.map(badge => [
        badge.id,
        badge
      ])
    );
    
    const badges = (result.results || [])
      .map(item => {
        const definition = badgeMap.get(item.badge_id);
        
        if (!definition) {
          return null;
        }
        
        return {
          ...definition,
          earned_at: item.earned_at
        };
      })
      .filter(Boolean);
    
    return Response.json({
      success: true,
      badges
    });
  } catch (error) {
    console.error("Get badges error:", error);
    
    return Response.json({
      success: false,
      message: error.message || "Failed to retrieve badges."
    }, {
      status: 500
    });
  }
}

async function getMatchThumbnailRoute(env, matchId, user) {
  try {
    const result = await env.DB.prepare(`
      SELECT
        m.*,
        m.scheduled_at AS scheduleAt,
        ht.id AS home_team_id,
        ht.name AS home_team_name,
        ht.logo AS home_team_logo,
        hu.username AS home_username,
        hu.profile_pic AS home_profile_pic,
        at.id AS away_team_id,
        at.name AS away_team_name,
        at.logo AS away_team_logo,
        au.username AS away_username,
        au.profile_pic AS away_profile_pic
      FROM matches m
      LEFT JOIN teams ht
        ON ht.id = m.home_team_id
      LEFT JOIN users hu
        ON hu.id = ht.owner_uid
      LEFT JOIN teams at
        ON at.id = m.away_team_id
      LEFT JOIN users au
        ON au.id = at.owner_uid
      WHERE m.id = ?
    `)
      .bind(matchId)
      .first();
    
    if (!result) {
      return Response.json({
        success: false,
        message: "Match not found."
      }, {
        status: 404
      });
    }
    
    const {
      home_team_id,
      home_team_name,
      home_team_logo,
      home_username,
      home_profile_pic,
      away_team_id,
      away_team_name,
      away_team_logo,
      away_username,
      away_profile_pic,
      ...match
    } = result;
    
    return Response.json({
      success: true,
      match: {
        ...match,
        scheduleAt: result.scheduleAt || result.scheduled_at || null,
        home_team: home_team_id ? {
          id: home_team_id,
          name: home_team_name,
          logo: home_team_logo,
          owner: {
            username: home_username,
            profile_pic: home_profile_pic
          }
        } : null,
        away_team: away_team_id ? {
          id: away_team_id,
          name: away_team_name,
          logo: away_team_logo,
          owner: {
            username: away_username,
            profile_pic: away_profile_pic
          }
        } : null
      }
    });
  } catch (error) {
    console.error("Get match thumbnail error:", error);
    
    return Response.json({
      success: false,
      message: "Unable to retrieve match information."
    }, {
      status: 500
    });
  }
}