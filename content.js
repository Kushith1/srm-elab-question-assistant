// eLab Question Assistant — local-only DOM reader.
// It does not click, type into, or submit the eLab editor.

function clean(value) {
  return (value || "").replace(/\s+/g, " ").trim();
}

function textOfFirst(selectors) {
  for (const selector of selectors) {
    const node = document.querySelector(selector);
    const value = clean(node?.innerText || node?.textContent);
    if (value) return value;
  }
  return "";
}

function findLabelValue(label) {
  // Generic fallback for pages where labels and values are rendered separately.
  const nodes = [...document.querySelectorAll("body *")];
  const labelNode = nodes.find(el =>
    el.children.length === 0 &&
    clean(el.textContent).replace(/:$/, "").toLowerCase() === label.toLowerCase()
  );
  if (!labelNode) return "";
  const parentText = clean(labelNode.parentElement?.innerText);
  return parentText.replace(new RegExp("^" + label + "\\s*:?", "i"), "").trim();
}

function getEditorText() {
  // Ace renders visible code in .ace_line elements. This reads the displayed text only.
  const lines = [...document.querySelectorAll(
    "#ace-editor .ace_line, #editor .ace_line, .ace_editor .ace_line"
  )];
  if (lines.length) return lines.map(line => line.textContent || "").join("\n").trim();

  const editor = document.querySelector("#ace-editor, #editor, .ace_editor");
  return clean(editor?.innerText || "");
}

function extractChallenge() {
  const bodyText = document.body?.innerText || "";
  const problem = textOfFirst([
    ".problem-description",
    "#problem-description",
    ".problem",
    "[class*='problemDescription']",
    "[class*='ProblemDescription']"
  ]);

  const course = findLabelValue("Course");
  const session = findLabelValue("Session");
  const level = findLabelValue("Level");
  const challenge = findLabelValue("Challenge");

  const keywordNodes = [...document.querySelectorAll(
    "[class*='keyword'], [class*='Keyword']"
  )];
  const keywords = [...new Set(keywordNodes
    .map(node => clean(node.innerText || node.textContent))
    .filter(Boolean))];

  return {
    schemaVersion: 1,
    source: location.hostname,
    url: location.href,
    capturedAt: new Date().toISOString(),
    title: clean(document.title),
    course,
    session,
    level,
    challenge,
    problem: problem || "",
    pageText: problem ? "" : clean(bodyText).slice(0, 12000),
    keywords,
    referenceCode: getEditorText()
  };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "ELAB_EXTRACT") {
    try {
      sendResponse({ ok: true, record: extractChallenge() });
    } catch (error) {
      sendResponse({ ok: false, error: String(error) });
    }
  }
  return true;
});