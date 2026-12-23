import { getChangelogEntries } from "../models/changelog.model.js";

export function renderChangelog(req, res) {
  const entries = getChangelogEntries();
  res.render("changelog", {
    pageTitle: "Changelog",
    activePage: "changelog",
    entries,
  });
}
