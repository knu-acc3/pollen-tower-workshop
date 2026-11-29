import {
	FLOORS,
	BRIEFS,
	payload,
	responseText,
	makeApplication,
	taskRecord,
	taskBoard,
} from "./core.mjs";
const $ = (id) => document.getElementById(id),
	connect = document.querySelector("polli-connect");
let current = 0,
	pending = null,
	board = [];
const desks = FLOORS.map((f) => ({
	brief: "",
	result: f.demo,
	source: "EXAMPLE",
	resultBrief: "Explore the " + f.name + " example",
}));
function status(text) {
	$("status").textContent = text;
}
function renderDesk() {
	const f = FLOORS[current],
		desk = desks[current];
	$("floor-num").textContent = `FLOOR ${f.number} · ${f.label}`;
	$("lift-position").textContent = "Floor " + f.number + " · " + f.name;
	$("office-name").textContent = f.name;
	$("office-summary").textContent = f.description;
	$("brief").value = desk.brief;
	$("result").textContent = desk.result;
	$("result-kind").textContent = desk.source;
	document.querySelectorAll("[data-floor]").forEach((e) => {
		const selected = Number(e.dataset.floor) === current;
		e.classList.toggle("selected", selected);
		e.setAttribute("aria-pressed", String(selected));
	});
	$("briefs").replaceChildren();
	BRIEFS[current].forEach((brief, i) => {
		const button = document.createElement("button");
		button.textContent = i === 0 ? "Try a starter brief" : "Try another idea";
		button.addEventListener("click", () => {
			$("brief").value = brief;
			desks[current].brief = brief;
			$("brief").focus();
		});
		$("briefs").append(button);
	});
}
function select(index, scroll = false) {
	desks[current].brief = $("brief").value;
	current = (index + FLOORS.length) % FLOORS.length;
	renderDesk();
	if (scroll)
		$("office").scrollIntoView({
			behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
				? "instant"
				: "smooth",
		});
}
function demo() {
	pending?.abort();
	const desk = desks[current];
	desk.resultBrief = "Explore the " + FLOORS[current].name + " example";
	desk.result = FLOORS[current].demo;
	desk.source = "EXAMPLE";
	$("result").textContent = desk.result;
	$("result-kind").textContent = desk.source;
	status("Hand-written example. No agent request or credits used.");
}
for (let i = 0; i < FLOORS.length; i++) {
	const b = document.createElement("button");
	b.className = "card";
	b.dataset.floor = i;
	const category = document.createElement("span"),
		title = document.createElement("strong"),
		description = document.createElement("p"),
		action = document.createElement("em");
	category.textContent = FLOORS[i].label;
	title.textContent = FLOORS[i].name;
	description.textContent = FLOORS[i].description;
	action.textContent = "Visit office";
	b.append(category, title, description, action);
	$("cards").append(b);
}
document
	.querySelectorAll("[data-floor]")
	.forEach((b) =>
		b.addEventListener("click", () => select(Number(b.dataset.floor), true)),
	);
$("previous-floor").addEventListener("click", () => select(current - 1));
$("next-floor").addEventListener("click", () => select(current + 1));
$("brief").addEventListener("input", () => {
	desks[current].brief = $("brief").value;
});
$("run").addEventListener("click", async () => {
	if (pending) return;
	const index = current,
		f = FLOORS[index],
		brief = $("brief").value;
	let body;
	try {
		body = payload(f, brief);
	} catch (error) {
		status(error.message);
		return;
	}
	if (!connect.apiKey) {
		status("Connect with Pollinations and approve your budget first.");
		return;
	}
	const active = new AbortController();
	pending = active;
	$("run").disabled = true;
	$("cancel").hidden = false;
	status("Asking " + f.name + ". One request may use your approved balance.");
	const timer = setTimeout(() => active.abort(), 120000);
	try {
		const res = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${connect.apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
			signal: active.signal,
		});
		if (!res.ok)
			throw Error(
				`Agent request failed (HTTP ${res.status}); no automatic retry.`,
			);
		const text = responseText(await res.json());
		active.signal.throwIfAborted();
		desks[index] = {
			...desks[index],
			result: text,
			source: "AGENT RESPONSE",
			resultBrief: brief,
		};
		if (current === index) renderDesk();
		status("Response received at " + f.name + ". Review it before acting.");
	} catch (error) {
		status(
			active.signal.aborted
				? "Request stopped or timed out; processed usage may still be charged."
				: error.message || "Request failed.",
		);
	} finally {
		clearTimeout(timer);
		pending = null;
		$("run").disabled = false;
		$("cancel").hidden = true;
	}
});
$("cancel").addEventListener("click", () => pending?.abort());
connect.addEventListener("change", () => {
	if (!connect.apiKey) pending?.abort();
});
$("demo").addEventListener("click", demo);
function persistBoard() {
	try {
		localStorage.setItem("little-tower-tasks", JSON.stringify(board));
		return true;
	} catch {
		$("board-status").textContent =
			"Browser storage unavailable. This board will last only for this visit.";
		return false;
	}
}
function renderBoard() {
	const root = $("task-cards");
	root.replaceChildren();
	$("board-empty").hidden = board.length > 0;
	board.forEach((task, i) => {
		const card = document.createElement("article"),
			heading = document.createElement("h3"),
			meta = document.createElement("p"),
			brief = document.createElement("p"),
			result = document.createElement("details"),
			summary = document.createElement("summary"),
			text = document.createElement("pre"),
			label = document.createElement("label"),
			stage = document.createElement("select");
		heading.textContent = FLOORS.find((f) => f.agent === task.floor).name;
		meta.className = "task-meta";
		meta.textContent = task.example ? "HAND-WRITTEN EXAMPLE" : "AGENT RESPONSE";
		brief.textContent = task.brief;
		summary.textContent = "Read saved result";
		text.textContent = task.result;
		result.append(summary, text);
		label.textContent = "Your decision";
		label.htmlFor = "decision-" + i;
		stage.id = label.htmlFor;
		for (const [value, title] of [
			["review", "Needs my review"],
			["approved", "Approved locally"],
			["revise", "Needs more work"],
		]) {
			const option = document.createElement("option");
			option.value = value;
			option.textContent = title;
			stage.append(option);
		}
		stage.value = task.stage;
		card.dataset.stage = task.stage;
		stage.addEventListener("change", () => {
			task.stage = stage.value;
			card.dataset.stage = task.stage;
			persistBoard();
			$("board-count").textContent =
				board.filter((item) => item.stage === "approved").length +
				" approved · " +
				board.filter((item) => item.stage === "review").length +
				" awaiting review";
		});
		card.append(meta, heading, brief, result, label, stage);
		root.append(card);
	});
	$("board-count").textContent =
		board.filter((task) => task.stage === "approved").length +
		" approved · " +
		board.filter((task) => task.stage === "review").length +
		" awaiting review";
}
$("save-result").addEventListener("click", () => {
	try {
		const desk = desks[current],
			brief =
				desk.resultBrief ||
				desk.brief ||
				(desk.source === "EXAMPLE"
					? "Explore the " + FLOORS[current].name + " example"
					: "");
		const record = taskRecord(
			FLOORS[current],
			brief,
			desk.result,
			desk.source === "EXAMPLE",
		);
		board = [
			record,
			...board.filter(
				(item) =>
					item.floor !== record.floor ||
					item.result !== record.result ||
					item.brief !== record.brief,
			),
		].slice(0, 12);
		const persisted = persistBoard();
		renderBoard();
		if (persisted)
			$("board-status").textContent =
				"Saved on this device. Mark your decision below; no external action is performed.";
	} catch (error) {
		status(error.message);
	}
});
$("export-board").addEventListener("click", () => {
	const lines = board
		.map((task) =>
			[
				FLOORS.find((f) => f.agent === task.floor).name,
				task.stage.toUpperCase(),
				task.example ? "Hand-written example" : "Agent response",
				"Brief: " + task.brief,
				task.result,
			].join("\n"),
		)
		.join("\n\n──────────\n\n");
	if (!lines) {
		$("board-status").textContent = "Save a result to the board first.";
		return;
	}
	const url = URL.createObjectURL(
			new Blob([lines], { type: "text/plain;charset=utf-8" }),
		),
		a = document.createElement("a");
	a.href = url;
	a.download = "little-tower-project-board.txt";
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 3000);
});
try {
	board = taskBoard(JSON.parse(localStorage.getItem("little-tower-tasks")));
} catch {}
renderBoard();
$("application").addEventListener("submit", (e) => {
	e.preventDefault();
	try {
		const record = makeApplication($("app-name").value, $("app-idea").value);
		localStorage.setItem("little-tower-application", JSON.stringify(record));
		$("app-status").textContent =
			"Saved in this browser only. Copy the details to share them.";
	} catch (error) {
		$("app-status").textContent = error.message;
	}
});
try {
	const saved = JSON.parse(localStorage.getItem("little-tower-application"));
	if (saved) {
		const record = makeApplication(saved.name, saved.idea);
		$("app-name").value = record.name;
		$("app-idea").value = record.idea;
	}
} catch {}
let dragging = false,
	start = 0,
	rotation = -12;
const tower = $("tower");
tower.addEventListener("pointerdown", (e) => {
	dragging = true;
	start = e.clientX;
});
window.addEventListener("pointerup", () => {
	dragging = false;
});
window.addEventListener("pointercancel", () => {
	dragging = false;
});
window.addEventListener("pointermove", (e) => {
	if (!dragging) return;
	rotation = Math.max(-25, Math.min(25, rotation + (e.clientX - start) * 0.2));
	start = e.clientX;
	tower.style.transform = `rotateY(${rotation}deg)`;
});
renderDesk();
