import test from "node:test";
import assert from "node:assert/strict";
import {
	FLOORS,
	payload,
	responseText,
	makeApplication,
	BRIEFS,
	taskRecord,
	taskBoard,
} from "./core.mjs";
test("uses a real community agent associated with the selected floor", () => {
	assert.match(
		payload(FLOORS[0], "Welcome me to this tower").model,
		/^community\//,
	);
	assert.notEqual(
		payload(FLOORS[0], "A task of sufficient length").model,
		payload(FLOORS[1], "A task of sufficient length").model,
	);
});
test("rejects arbitrary agents and short briefs", () => {
	assert.throws(() =>
		payload({ agent: "private" }, "A task of sufficient length"),
	);
	assert.throws(() => payload(FLOORS[0], "short"));
});
test("rejects empty responses and accepts actual text", () => {
	assert.throws(() => responseText({ choices: [] }));
	assert.equal(
		responseText({ choices: [{ message: { content: "Ready" } }] }),
		"Ready",
	);
});
test("local application has only intended fields and bounds", () => {
	assert.deepEqual(makeApplication("  Example  ", "  A company  "), {
		name: "Example",
		idea: "A company",
	});
	assert.throws(() => makeApplication("", "idea"));
});

test("starter briefs fit the existing request bounds for every floor", () => {
	for (let i = 0; i < FLOORS.length; i++)
		for (const brief of BRIEFS[i])
			assert.equal(payload(FLOORS[i], brief).model, FLOORS[i].agent);
});
test("project board keeps bounded plain records with safe decisions and no credentials", () => {
	const task = taskRecord(
		FLOORS[0],
		"Plan a small project",
		"A useful result",
		true,
	);
	assert.equal(task.stage, "review");
	const board = taskBoard([
		{ ...task, stage: "approved", token: "do-not-store" },
		null,
		{ ...task, floor: "unlisted" },
		...Array(20).fill(task),
	]);
	assert.ok(board.length <= 12);
	assert.equal(board[0].stage, "approved");
	assert.equal(
		taskBoard([{ ...task, stage: "external-action" }])[0].stage,
		"review",
	);
	assert.ok(!JSON.stringify(board).includes("do-not-store"));
	assert.throws(() => taskRecord(FLOORS[0], "", "result"));
});
