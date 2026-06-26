import test from "node:test";
import assert from "node:assert/strict";
import { verifyAccessToken } from "../utils/jwt.js";
import { registerUser } from "../services/authService.js";
import { createJob } from "../services/jobService.js";
import { sendMessage } from "../services/messageService.js";
import { createNotification } from "../services/notificationService.js";
import { createPaymentIntent } from "../services/paymentService.js";
import { createProposal } from "../services/proposalService.js";
import { createReview } from "../services/reviewService.js";
import { createUser } from "../services/userService.js";

async function withFrozenClock(callback) {
  const originalNow = Date.now;
  Date.now = () => 1782460000000;

  try {
    await callback();
  } finally {
    Date.now = originalNow;
  }
}

test("service IDs remain unique within the same millisecond", async () => {
  await withFrozenClock(async () => {
    const [firstUser, secondUser] = await Promise.all([
      createUser({ email: "same-ms-a@example.com" }),
      createUser({ email: "same-ms-b@example.com" })
    ]);
    const [firstJob, secondJob] = await Promise.all([
      createJob({ title: "A", description: "A description", budgetMin: 1, budgetMax: 2, categoryId: "cat", skills: ["js"] }),
      createJob({ title: "B", description: "B description", budgetMin: 1, budgetMax: 2, categoryId: "cat", skills: ["js"] })
    ]);
    const [firstProposal, secondProposal] = await Promise.all([
      createProposal({ jobId: firstJob.id, freelancerId: firstUser.id }),
      createProposal({ jobId: secondJob.id, freelancerId: secondUser.id })
    ]);
    const [firstPayment, secondPayment] = await Promise.all([
      createPaymentIntent({ amount: 10 }),
      createPaymentIntent({ amount: 20 })
    ]);
    const [firstMessage, secondMessage] = await Promise.all([
      sendMessage({ from: firstUser.id, to: secondUser.id, body: "hello" }),
      sendMessage({ from: secondUser.id, to: firstUser.id, body: "hi" })
    ]);
    const [firstNotification, secondNotification] = await Promise.all([
      createNotification({ userId: firstUser.id, title: "A" }),
      createNotification({ userId: secondUser.id, title: "B" })
    ]);
    const [firstReview, secondReview] = await Promise.all([
      createReview({ jobId: firstJob.id, rating: 5 }),
      createReview({ jobId: secondJob.id, rating: 4 })
    ]);

    const ids = [
      firstUser.id,
      secondUser.id,
      firstJob.id,
      secondJob.id,
      firstProposal.id,
      secondProposal.id,
      firstPayment.paymentId,
      secondPayment.paymentId,
      firstMessage.id,
      secondMessage.id,
      firstNotification.id,
      secondNotification.id,
      firstReview.id,
      secondReview.id
    ];

    assert.equal(new Set(ids).size, ids.length);
    assert.ok(firstUser.id.startsWith("usr_1782460000000"));
    assert.ok(secondUser.id.startsWith("usr_1782460000000"));
    assert.ok(firstJob.id.startsWith("job_1782460000000"));
    assert.ok(secondPayment.paymentId.startsWith("pay_1782460000000"));
  });
});

test("registerUser reuses the generated user id as the JWT subject", async () => {
  await withFrozenClock(async () => {
    const registered = await registerUser({ email: "registered@example.com", role: "client" });
    const tokenPayload = verifyAccessToken(registered.token);

    assert.equal(tokenPayload.sub, registered.id);
    assert.ok(registered.id.startsWith("usr_1782460000000"));
  });
});
