export const FLOORS = [
	{
		name: "Lobby Concierge",
		number: "01",
		label: "WELCOME DESK",
		agent: "community/Marcus-Mok-GH/pt-lobby",
		description:
			"A friendly front desk for exploring ideas and choosing where to start.",
		demo: "Example only · No model request\n\nWelcome to Little Tower. Start with the problem you want to solve, then choose one small experiment. Patchwork can explain a change; Seedbank can help you think about seeds and growers.",
	},
	{
		name: "Patchwork",
		number: "02",
		label: "UPGRADE STUDIO",
		agent: "community/tomdacatto/tower-patchwork",
		description:
			"A fictional studio that turns open-source changes into readable upgrade guidance.",
		demo: "Example only · No model request\n\nUpgrade note: Check the release notes and list breaking changes before updating. Test the new version in a separate environment, back up your configuration, and roll out gradually.",
	},
	{
		name: "Seedbank",
		number: "03",
		label: "GROWERS NETWORK",
		agent: "community/tomdacatto/tower-seedbank",
		description:
			"A fictional seed exchange exploring how growers can preserve and share varieties.",
		demo: "Example only · No model request\n\nA seed swap starts with a clear inventory, harvest dates and local growing conditions. Ask participants about seed health and applicable local rules before sharing.",
	},
];
export function payload(floor, brief) {
	if (!FLOORS.includes(floor)) throw Error("Unknown floor");
	let task = brief.trim();
	if (task.length < 10 || task.length > 2000)
		throw Error("Please write a brief of 10 to 2000 characters.");
	return {
		model: floor.agent,
		messages: [{ role: "user", content: task }],
		max_tokens: 1200,
	};
}
export function responseText(data) {
	const result = data?.choices?.[0]?.message?.content;
	if (typeof result !== "string" || !result.trim())
		throw Error("Agent did not return a readable response.");
	return result;
}
export function makeApplication(name, idea) {
	name = name.trim();
	idea = idea.trim();
	if (!name || !idea || name.length > 80 || idea.length > 1000)
		throw Error("Add a short company name and idea.");
	return { name, idea };
}
export const BRIEFS = [
	[
		"Plan my first visit to the tower and suggest one small project I can finish today.",
		"Help me turn a vague app idea into a three-step experiment with a clear finish line.",
	],
	[
		"Draft an upgrade checklist for an open-source project: backup, compatibility checks, testing and rollback.",
		"Write a short release note template that explains what changed and who needs to act.",
	],
	[
		"Plan a small community seed swap, including inventory, labels, participant questions and local rule checks.",
		"Design a simple seed journal with fields for variety, source, dates and observations.",
	],
];
export function taskRecord(floor, brief, result, example = false) {
	if (
		!FLOORS.includes(floor) ||
		typeof brief !== "string" ||
		typeof result !== "string" ||
		!brief.trim() ||
		!result.trim()
	)
		throw Error("Add a brief and a result before saving.");
	return {
		floor: floor.agent,
		brief: brief.trim().slice(0, 2000),
		result: result.slice(0, 16000),
		example: Boolean(example),
		stage: "review",
	};
}
export function taskBoard(value) {
	if (!Array.isArray(value)) return [];
	return value.slice(0, 12).flatMap((item) => {
		try {
			const floor = FLOORS.find((f) => f.agent === item?.floor);
			const record = taskRecord(floor, item.brief, item.result, item.example);
			if (["review", "approved", "revise"].includes(item.stage))
				record.stage = item.stage;
			return [record];
		} catch {
			return [];
		}
	});
}
