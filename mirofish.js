const stepData = [
    {
        index: "01",
        title: "Graph Build",
        body:
            "Extract entities, relationships, memory fragments, and latent tensions from the uploaded seed materials so the world has a structured substrate before agents begin acting.",
        api: "/api/graph/ontology/generate -> /api/graph/build",
        metrics: [
            "Entity ontology is drafted from raw documents.",
            "GraphRAG memory nodes are staged for retrieval.",
            "Confidence signals surface missing source coverage."
        ]
    },
    {
        index: "02",
        title: "Environment Setup",
        body:
            "Turn the graph into a living environment by defining actor roles, platform topology, group affinities, and the initial emotional weather that shapes agent decisions.",
        api: "/api/environment/configure",
        metrics: [
            "Agents inherit personas from entities and cohorts.",
            "Platform rules alter how quickly narratives spread.",
            "Counterfactual interventions can be injected before launch."
        ]
    },
    {
        index: "03",
        title: "Simulation",
        body:
            "Run multi-round interactions where agents post, react, organize, hesitate, and mutate their beliefs over time while the system tracks cascade formation and narrative branching.",
        api: "/api/simulation/start",
        metrics: [
            "Dual-platform propagation runs in parallel.",
            "Temporal memory updates after every round.",
            "Interventions can be replayed with different timings."
        ]
    },
    {
        index: "04",
        title: "Report",
        body:
            "Summarize the strongest predicted trajectories, identify inflection points, and separate robust signals from fragile branches so decision makers know what matters most.",
        api: "/api/report/generate",
        metrics: [
            "Dominant scenarios are ranked by support.",
            "Turning points are tied back to graph evidence.",
            "Confidence notes flag what additional data would help."
        ]
    },
    {
        index: "05",
        title: "Interaction",
        body:
            "Keep exploring the synthetic world by talking directly with agents or a report assistant to inspect motives, ask what-if questions, and stress-test alternative actions.",
        api: "/api/report/chat -> /api/interaction/chat",
        metrics: [
            "Query specific agents or clusters.",
            "Probe why a branch emerged or collapsed.",
            "Continue the world after the report is published."
        ]
    }
];

const reportVariants = [
    {
        title: "Sentiment inversion occurs on day two.",
        copy:
            "Early outrage cools only if the apology is paired with a visible accountability action. Without that second signal, the model expects renewed amplification by adjacent communities.",
        tags: ["High confidence", "PR intervention window: 18h", "Most reactive cluster: alumni"]
    },
    {
        title: "Narrative fragmentation outpaces official messaging.",
        copy:
            "Students and local media briefly align, then split into competing interpretations once insider accounts begin contradicting the institution's timeline.",
        tags: ["Medium-high confidence", "Watch local press", "Counter-message risk: high"]
    },
    {
        title: "A fast concession prevents the second wave.",
        copy:
            "If corrective action lands before influential alumni accounts post, the model projects a shorter outrage cycle and lower long-tail reputational damage.",
        tags: ["Conditional branch", "Action deadline: 12h", "Recovery curve: moderate"]
    }
];

const timelineEvents = [
    "Seed files indexed and chunked into graph-ready passages.",
    "Ontology draft generated with role, platform, event, and institution entities.",
    "Simulation prompt parsed into trigger, counterfactual action, and time horizon.",
    "Agent personas assigned with platform-specific response weights.",
    "Narrative drift detected between student and alumni clusters.",
    "Report agent identified the highest leverage intervention window."
];

const driftVariants = [
    {
        title: "Rumor velocity climbing",
        copy: "The graph predicts attention will jump once alumni narratives connect to local press framing."
    },
    {
        title: "Institutional trust stabilizing",
        copy: "Early remediation reduces cross-cluster contagion and keeps most discussion inside the originating community."
    },
    {
        title: "Media bridge accounts becoming critical",
        copy: "A small set of connectors is amplifying low-confidence claims into mainstream visibility."
    }
];

const detail = document.getElementById("step-detail");
const stepButtons = Array.from(document.querySelectorAll(".step-chip"));
const rounds = document.getElementById("rounds");
const roundsOutput = document.getElementById("rounds-output");
const heroRounds = document.getElementById("hero-rounds");
const heroAgentCount = document.getElementById("hero-agent-count");
const graphNodes = document.getElementById("graph-nodes");
const graphEdges = document.getElementById("graph-edges");
const graphPersonas = document.getElementById("graph-personas");
const worldStatus = document.getElementById("world-status");
const timeline = document.getElementById("timeline");
const reportCard = document.getElementById("report-card");
const driftTitle = document.getElementById("drift-title");
const driftCopy = document.getElementById("drift-copy");
const statusFeed = document.getElementById("status-feed");
const fileInput = document.getElementById("seed-files");
const fileStack = document.getElementById("file-stack");
const dropzone = document.getElementById("dropzone");
const scenarioInput = document.getElementById("scenario-input");
const presetButtons = Array.from(document.querySelectorAll(".mini-btn"));
const runButtons = [
    document.getElementById("run-simulation"),
    document.getElementById("run-from-hero")
];
const focusCompose = document.getElementById("focus-compose");

let activeStep = 0;
let reportIndex = 0;
let driftIndex = 0;

function renderStep(stepIndex) {
    const step = stepData[stepIndex];
    detail.innerHTML = `
        <div class="step-detail__grid">
            <section>
                <p class="eyebrow">Step ${step.index}</p>
                <h3>${step.title}</h3>
                <p>${step.body}</p>
            </section>
            <section class="step-detail__meta">
                <article class="step-detail__meta-card">
                    <p class="panel__eyebrow">Primary API</p>
                    <strong>${step.api}</strong>
                </article>
                <article class="step-detail__meta-card">
                    <p class="panel__eyebrow">Interface Focus</p>
                    <ul>
                        ${step.metrics.map((item) => `<li>${item}</li>`).join("")}
                    </ul>
                </article>
            </section>
        </div>
    `;

    stepButtons.forEach((button, index) => {
        button.classList.toggle("is-active", index === stepIndex);
    });
}

function updateRounds() {
    const value = Number(rounds.value);
    roundsOutput.textContent = `${value} cycles`;
    heroRounds.textContent = `${value} cycles`;
    heroAgentCount.textContent = Intl.NumberFormat("en-US").format(9200 + value * 91);
}

function addTimelineEntry(message) {
    const now = new Date();
    const stamp = now.toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });

    const item = document.createElement("li");
    item.innerHTML = `<span>${stamp}</span><p>${message}</p>`;
    timeline.prepend(item);

    while (timeline.children.length > 6) {
        timeline.removeChild(timeline.lastElementChild);
    }
}

function rotateReport() {
    reportIndex = (reportIndex + 1) % reportVariants.length;
    const variant = reportVariants[reportIndex];
    reportCard.innerHTML = `
        <h4>${variant.title}</h4>
        <p>${variant.copy}</p>
        <div class="report-tags">${variant.tags.map((tag) => `<span>${tag}</span>`).join("")}</div>
    `;
}

function rotateDrift() {
    driftIndex = (driftIndex + 1) % driftVariants.length;
    const variant = driftVariants[driftIndex];
    driftTitle.textContent = variant.title;
    driftCopy.textContent = variant.copy;
}

function pulseStatusFeed() {
    const prompt = scenarioInput.value.trim();
    const shortened = prompt.length > 96 ? `${prompt.slice(0, 93)}...` : prompt;
    statusFeed.innerHTML = `
        <li>Prompt focus: ${shortened || "No scenario entered yet."}</li>
        <li>Round budget tuned to ${rounds.value} cycles for the current mirror world.</li>
        <li>Graph surface now favors intervention tracing, cluster drift, and narrative branch visibility.</li>
    `;
}

function randomBetween(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function runSimulation() {
    const roundValue = Number(rounds.value);
    const nodeCount = randomBetween(120, 180) + Math.floor(roundValue * 0.6);
    const edgeCount = nodeCount * 2 + randomBetween(80, 180);
    const personaCount = randomBetween(48, 92);

    worldStatus.textContent = "Simulation active";
    graphNodes.textContent = String(nodeCount);
    graphEdges.textContent = String(edgeCount);
    graphPersonas.textContent = String(personaCount);

    addTimelineEntry("Launch command accepted. Mirror-world simulation is now running.");
    addTimelineEntry(timelineEvents[randomBetween(0, timelineEvents.length - 1)]);
    rotateReport();
    rotateDrift();
    pulseStatusFeed();

    const nextStep = (activeStep + 1) % stepData.length;
    activeStep = nextStep;
    renderStep(activeStep);
}

function renderFiles(files) {
    if (!files.length) {
        return;
    }

    const fragment = document.createDocumentFragment();
    files.forEach((file) => {
        const pill = document.createElement("div");
        pill.className = "file-pill";
        const sizeLabel = file.size
            ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
            : "local file";
        pill.innerHTML = `
            <span class="file-pill__name">${file.name}</span>
            <span class="file-pill__meta">${sizeLabel}</span>
        `;
        fragment.prepend(pill);
    });
    fileStack.prepend(fragment);
}

stepButtons.forEach((button) => {
    button.addEventListener("click", () => {
        activeStep = Number(button.dataset.step);
        renderStep(activeStep);
    });
});

rounds.addEventListener("input", updateRounds);
scenarioInput.addEventListener("input", pulseStatusFeed);

presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
        presetButtons.forEach((item) => item.classList.remove("is-selected"));
        button.classList.add("is-selected");
    });
});

runButtons.forEach((button) => {
    button.addEventListener("click", runSimulation);
});

focusCompose.addEventListener("click", () => {
    document.getElementById("workspace").scrollIntoView({ behavior: "smooth", block: "start" });
    scenarioInput.focus();
});

fileInput.addEventListener("change", () => {
    renderFiles(Array.from(fileInput.files || []));
    addTimelineEntry("Additional seed material added to the workspace.");
});

["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropzone.classList.add("is-dragover");
    });
});

["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropzone.classList.remove("is-dragover");
    });
});

dropzone.addEventListener("drop", (event) => {
    const files = Array.from(event.dataTransfer?.files || []);
    renderFiles(files);
    if (files.length) {
        addTimelineEntry(`Dropped ${files.length} new seed file${files.length === 1 ? "" : "s"} into the sandbox.`);
    }
});

renderStep(activeStep);
updateRounds();
pulseStatusFeed();
