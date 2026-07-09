document.addEventListener("DOMContentLoaded", () => {
    chrome.storage.local.get(["researchNotes"], (result) => {
        if (result.researchNotes) {
            document.getElementById("notes").value = result.researchNotes;
        }
    });
});

document
    .getElementById("summarize-button")
    .addEventListener("click", summarizeText);

document
    .getElementById("save-notes-button")
    .addEventListener("click", saveNotes);

document
    .getElementById("suggest-button")
    .addEventListener("click", suggestTopics);

async function callResearchApi(content, operation) {
    const response = await fetch(
        "https://ai-research-assistant-fvbn.onrender.com/api/research/process",
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content, operation }),
        }
    );

    const raw = await response.text();

    if (!response.ok) {
        // Backend returned an error (e.g. 500 with a stack trace body).
        console.error(`API error ${response.status}:`, raw);
        throw new Error(`Server error (${response.status}). Check backend logs.`);
    }

    // Try to parse as JSON; fall back to raw text if backend ever
    // returns plain text instead of { "result": "..." }.
    try {
        const data = JSON.parse(raw);
        return data.result ?? raw;
    } catch {
        return raw;
    }
}

async function summarizeText() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const [{ result }] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => window.getSelection().toString() || document.body.innerText,
        });

        if (!result) {
            showResults("No text selected or found on the page.");
            return;
        }

        const summary = await callResearchApi(result, "summarize");

        showResults(summary);
        document.getElementById("notes").value = summary;
    } catch (error) {
        console.error(error);
        showResults("Unable to summarize the content. " + error.message);
    }
}

async function suggestTopics() {
    const notes = document.getElementById("notes").value.trim();

    if (!notes) {
        showResults("Write or summarize some notes first.");
        return;
    }

    try {
        const suggestions = await callResearchApi(notes, "suggest");
        showResults(suggestions);
    } catch (error) {
        console.error(error);
        showResults("Unable to fetch suggestions. " + error.message);
    }
}

function saveNotes() {
    const notes = document.getElementById("notes").value;
    chrome.storage.local.set({ researchNotes: notes }, function () {
        alert("Notes saved!");
    });
}

function showResults(content) {
    const results = document.getElementById("results");
    const p = document.createElement("p");
    p.style.whiteSpace = "pre-wrap"; // preserves \n line breaks safely
    p.textContent = content;         // textContent, not innerHTML — avoids
                                      // injecting raw HTML/stack traces as markup
    results.innerHTML = "";
    const wrapper = document.createElement("div");
    wrapper.className = "result-item";
    const inner = document.createElement("div");
    inner.className = "result-content";
    inner.appendChild(p);
    wrapper.appendChild(inner);
    results.appendChild(wrapper);
}