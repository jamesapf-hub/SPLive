import { useEffect, useMemo, useState } from "react";
import {
  ALL_YEAR_KEYS,
  EXPLORE_TOPICS,
  cloneDefaultCurriculum,
  getDefaultYearCurriculum,
  getYearCurriculum,
  type YearCurriculumConfig,
} from "../../explore/curriculumConfig";
import { GEOGRAPHY_QUESTIONS } from "../../explore/geographyData";
import { HISTORY_QUESTIONS } from "../../explore/historyData";
import { LANGUAGES_QUESTIONS } from "../../explore/languagesData";
import { SCIENCE_QUESTIONS } from "../../explore/scienceData";
import type { ExploreSubject, ExploreTopicId } from "../../explore/types";
import { staffApi, yearGroupLabel, type SchoolSettings } from "./api";

const SUBJECT_SECTIONS: Array<{ id: ExploreSubject; label: string; icon: string }> = [
  { id: "science", label: "Science", icon: "🔬" },
  { id: "geography", label: "Geography", icon: "🗺" },
  { id: "history", label: "History", icon: "🏛" },
  { id: "languages", label: "Languages (MFL)", icon: "🌍" },
];

const ALL_EXPLORE_QUESTIONS = [
  ...SCIENCE_QUESTIONS,
  ...GEOGRAPHY_QUESTIONS,
  ...HISTORY_QUESTIONS,
  ...LANGUAGES_QUESTIONS,
];

function countByTopic(): Map<ExploreTopicId, number> {
  const counts = new Map<ExploreTopicId, number>();
  for (const q of ALL_EXPLORE_QUESTIONS) {
    counts.set(q.topic, (counts.get(q.topic) ?? 0) + 1);
  }
  return counts;
}

export function CurriculumTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(3);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const topicCounts = useMemo(() => countByTopic(), []);

  useEffect(() => {
    let active = true;
    staffApi
      .getSettings()
      .then((res) => {
        if (!active) return;
        setSettings(res.settings);
        setCanEdit(res.canEdit);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load curriculum settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateYear(year: number, updater: (prev: YearCurriculumConfig) => YearCurriculumConfig) {
    if (!settings || !canEdit) return;
    const key = String(year);
    const current = getYearCurriculum(settings.curriculum, year);
    const nextYear = updater(current);
    setSettings({
      ...settings,
      curriculum: {
        ...settings.curriculum,
        [key]: nextYear,
      },
    });
    setDirty(true);
    setNotice("");
  }

  function handleToggleTopic(topicId: ExploreTopicId) {
    updateYear(selectedYear, (prev) => {
      const has = prev.exploreTopics.includes(topicId);
      const exploreTopics = has
        ? prev.exploreTopics.filter((id) => id !== topicId)
        : [...prev.exploreTopics, topicId];
      return { ...prev, exploreTopics };
    });
  }

  function handleResetYear() {
    if (!canEdit) return;
    updateYear(selectedYear, () => getDefaultYearCurriculum(selectedYear));
  }

  function handleResetAll() {
    if (!settings || !canEdit) return;
    setSettings({
      ...settings,
      curriculum: cloneDefaultCurriculum(),
    });
    setDirty(true);
    setNotice("");
  }

  async function handleSave() {
    if (!settings || !canEdit) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.putSettings(settings);
      setSettings(res.settings);
      setDirty(false);
      setNotice("Curriculum saved for all pupils.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save curriculum settings.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="panel">
        <p className="muted">Loading school curriculum…</p>
      </section>
    );
  }

  if (!settings) {
    return (
      <section className="panel">
        <div className="banner banner--error">{error || "Unable to load curriculum settings."}</div>
      </section>
    );
  }

  const yearConfig = getYearCurriculum(settings.curriculum, selectedYear);
  const langsEnabled =
    yearConfig.exploreTopics.includes("lang_french") ||
    yearConfig.exploreTopics.includes("lang_spanish");

  return (
    <div className="form-stack" style={{ gap: 0 }}>
      <section className="panel" style={{ borderBottom: "1px solid var(--hairline)" }}>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Year Curriculum &amp; Topics</h2>
            <p className="muted" style={{ margin: "2px 0 0" }}>
              Choose which modules and Explore topics appear in each year&apos;s hub — e.g. add Magnets to Year 2 or Year 4, switch French/Spanish, or toggle 11+ Prep.
            </p>
          </div>
          {canEdit && (
            <div className="action-group">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={saving}
                onClick={handleResetYear}
              >
                Reset {yearGroupLabel(selectedYear)}
              </button>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={saving}
                onClick={handleResetAll}
              >
                Reset All
              </button>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                disabled={saving || !dirty}
                onClick={() => void handleSave()}
              >
                {saving ? "Saving…" : dirty ? "Save Curriculum" : "Saved"}
              </button>
            </div>
          )}
        </div>

        {!canEdit && (
          <div className="banner banner--info" style={{ marginTop: 10 }}>
            Read-only view. Only Headteacher/SLT or School Admin accounts can modify curriculum settings.
          </div>
        )}
        {error && (
          <div className="banner banner--error" role="alert" style={{ marginTop: 10 }}>
            {error}
          </div>
        )}
        {notice && (
          <div className="banner banner--success" style={{ marginTop: 10 }}>
            {notice}
          </div>
        )}
      </section>

      <div className="curriculum-year-tabs" role="tablist" aria-label="Choose year group">
        {ALL_YEAR_KEYS.map((key) => {
          const y = Number(key);
          const cfg = getYearCurriculum(settings.curriculum, y);
          const active = y === selectedYear;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`curriculum-year-tab${active ? " curriculum-year-tab--active" : ""}`}
              onClick={() => setSelectedYear(y)}
            >
              <span>{yearGroupLabel(y)}</span>
              <span className="curriculum-year-count">
                {cfg.exploreEnabled ? cfg.exploreTopics.length : "Off"}
              </span>
            </button>
          );
        })}
      </div>

      <section className="panel" style={{ borderBottom: "1px solid var(--hairline)" }}>
        <h3 style={{ margin: "0 0 10px", fontSize: "0.95rem" }}>
          {yearGroupLabel(selectedYear)} Hub Modules
        </h3>
        <div className="curriculum-modules-grid">
          <label className={`curriculum-topic-card${yearConfig.exploreEnabled ? " curriculum-topic-card--on" : ""}`}>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={yearConfig.exploreEnabled}
              onChange={(e) =>
                updateYear(selectedYear, (prev) => ({
                  ...prev,
                  exploreEnabled: e.target.checked,
                }))
              }
            />
            <span className="curriculum-topic-copy">
              <strong>🌍 Explore Hub</strong>
              <span className="muted">Show Science, Geography, History &amp; Languages tile in {yearGroupLabel(selectedYear)}.</span>
            </span>
          </label>

          <label className={`curriculum-topic-card${yearConfig.elevenPlusEnabled ? " curriculum-topic-card--on" : ""}`}>
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={yearConfig.elevenPlusEnabled}
              onChange={(e) =>
                updateYear(selectedYear, (prev) => ({
                  ...prev,
                  elevenPlusEnabled: e.target.checked,
                }))
              }
            />
            <span className="curriculum-topic-copy">
              <strong>🧩 11+ Prep</strong>
              <span className="muted">Show Non-Verbal, Spatial &amp; Verbal Reasoning tile.</span>
            </span>
          </label>

          {selectedYear === 2 && (
            <label className={`curriculum-topic-card${yearConfig.ks1MocksEnabled ? " curriculum-topic-card--on" : ""}`}>
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={yearConfig.ks1MocksEnabled}
                onChange={(e) =>
                  updateYear(selectedYear, (prev) => ({
                    ...prev,
                    ks1MocksEnabled: e.target.checked,
                  }))
                }
              />
              <span className="curriculum-topic-copy">
                <strong>📝 KS1 SATs Mocks</strong>
                <span className="muted">Show original Year 2 SATs-format mock papers.</span>
              </span>
            </label>
          )}
        </div>

        {langsEnabled && (
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.86rem", fontWeight: 700 }}>Default language:</span>
            <label className="checkbox-row">
              <input
                type="radio"
                name={`lang-y${selectedYear}`}
                disabled={!canEdit}
                checked={yearConfig.defaultLanguage === "french"}
                onChange={() =>
                  updateYear(selectedYear, (prev) => ({ ...prev, defaultLanguage: "french" }))
                }
              />
              <span>🇫🇷 French</span>
            </label>
            <label className="checkbox-row">
              <input
                type="radio"
                name={`lang-y${selectedYear}`}
                disabled={!canEdit}
                checked={yearConfig.defaultLanguage === "spanish"}
                onChange={() =>
                  updateYear(selectedYear, (prev) => ({ ...prev, defaultLanguage: "spanish" }))
                }
              />
              <span>🇪🇸 Spanish</span>
            </label>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-header" style={{ marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: "0.95rem" }}>
              {yearGroupLabel(selectedYear)} Explore Topics ({yearConfig.exploreTopics.length} enabled)
            </h3>
            <p className="muted" style={{ margin: "2px 0 0" }}>
              Pupils only see questions from checked topics. UK default badges show typical National Curriculum placement.
            </p>
          </div>
        </div>

        <div className="form-stack" style={{ gap: 18 }}>
          {SUBJECT_SECTIONS.map((sec) => {
            const topics = EXPLORE_TOPICS.filter((t) => t.subject === sec.id);
            return (
              <div key={sec.id}>
                <h4 className="curriculum-subject-heading">
                  {sec.icon} {sec.label}
                </h4>
                <div className="curriculum-topics-grid">
                  {topics.map((topic) => {
                    const checked = yearConfig.exploreTopics.includes(topic.id);
                    const qCount = topicCounts.get(topic.id) ?? 0;
                    const bandLabel =
                      topic.stageBand === "ks1" ? "KS1" : topic.stageBand === "ks2" ? "KS2" : "All";
                    return (
                      <label
                        key={topic.id}
                        className={`curriculum-topic-card${checked ? " curriculum-topic-card--on" : ""}${!yearConfig.exploreEnabled ? " curriculum-topic-card--dim" : ""}`}
                      >
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={checked}
                          onChange={() => handleToggleTopic(topic.id)}
                        />
                        <span className="curriculum-topic-copy">
                          <span className="curriculum-topic-title-row">
                            <strong>{topic.label}</strong>
                            <span className="curriculum-topic-badge">{bandLabel} · {qCount} Qs</span>
                          </span>
                          <span className="muted" style={{ fontSize: "0.8rem" }}>
                            {topic.description}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
