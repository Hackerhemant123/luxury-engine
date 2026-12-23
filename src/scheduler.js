const DEFAULT_INTERVAL_MS = 30 * 1000;
const DEFAULT_MISSED_GRACE_MS = 15 * 60 * 1000;

function createScheduler(options = {}) {
  const {
    readyPostsService,
    instagramService,
    intervalMs = DEFAULT_INTERVAL_MS,
    missedGraceMs = DEFAULT_MISSED_GRACE_MS,
    now = () => Date.now(),
  } = options;

  let running = false;
  let timer = null;

  async function tick() {
    if (running) return { skipped: true, published: [], missed: [], errors: [] };
    running = true;
    const published = [];
    const missed = [];
    const errors = [];

    try {
      const currentNow = now();
      const posts = readyPostsService.readAll();

      for (const post of posts) {
        if (post.status === "publishing" || post.status !== "scheduled") continue;
        if (!post.scheduledAt) continue;

        const scheduledMs = Date.parse(post.scheduledAt);
        if (Number.isNaN(scheduledMs) || scheduledMs > currentNow) continue;

        if (currentNow - scheduledMs > missedGraceMs) {
          readyPostsService.patchPost(post.id, {
            status: "missed",
            lastError: "Missed scheduled window (more than 15 minutes past scheduled time)",
          });
          missed.push(post.id);
          continue;
        }

        try {
          await instagramService.publishReadyPost(post.id);
          published.push(post.id);
        } catch (err) {
          errors.push({ id: post.id, error: err.message });
        }
      }
      return { skipped: false, published, missed, errors };
    } finally {
      running = false;
    }
  }

  function start() {
    if (timer) return;
    timer = setInterval(() => {
      tick().catch(() => {});
    }, intervalMs);
    if (typeof timer.unref === "function") timer.unref();
  }

  function stop() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  return { tick, start, stop };
}

module.exports = {
  createScheduler,
  DEFAULT_INTERVAL_MS,
  DEFAULT_MISSED_GRACE_MS,
};
