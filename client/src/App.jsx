import React, { useCallback, useEffect, useMemo, useState } from "react";
import "./styles.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

export default function App() {
  const [activeTab, setActiveTab] = useState("report"); // "report" | "dashboard"

  const [options, setOptions] = useState({
    buildings: [],
    floors: [],
    locations: [],
    systems: [],
    items: [],
    defects: [],
    urgencies: [],
    statuses: [],
  });

  // Report submission form state
  const [buildingId, setBuildingId] = useState("");
  const [floorId, setFloorId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [systemId, setSystemId] = useState("");
  const [itemId, setItemId] = useState("");
  const [defectId, setDefectId] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);
  const [formError, setFormError] = useState("");

  // Technician dashboard state
  const [reports, setReports] = useState([]);
  const [urgencyFilter, setUrgencyFilter] = useState("ALL");
  const [showCompleted, setShowCompleted] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [dashError, setDashError] = useState("");
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/options.php`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load options");
        return data;
      })
      .then((data) => {
        if (!active) return;
        setOptions({
          buildings: data.buildings || [],
          floors: data.floors || [],
          locations: data.locations || [],
          systems: data.systems || [],
          items: data.items || [],
          defects: data.defects || [],
          urgencies: data.urgencies || [],
          statuses: data.statuses || [],
        });
      })
      .catch((err) => {
        if (active) setFormError(err.message);
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchReports = useCallback(async () => {
    setLoadingReports(true);
    setDashError("");
    try {
      const res = await fetch(`${API_BASE}/reports.php`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load reports");
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      setDashError(err.message);
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "dashboard") {
      fetchReports();
    }
  }, [activeTab, fetchReports]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const floorsForBuilding = useMemo(
    () => options.floors.filter((f) => String(f.building_id) === String(buildingId)),
    [options.floors, buildingId]
  );

  const locationsForFloor = useMemo(
    () => options.locations.filter((l) => String(l.floor_id) === String(floorId)),
    [options.locations, floorId]
  );

  const itemsForSystem = useMemo(
    () => options.items.filter((i) => String(i.system_id) === String(systemId)),
    [options.items, systemId]
  );

  const selectedDefect = useMemo(
    () => options.defects.find((d) => String(d.defect_id) === String(defectId)),
    [options.defects, defectId]
  );

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0] || null;
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    if (!file) {
      setPhotoFile(null);
      setPhotoPreviewUrl("");
      return;
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const resetFormForAnother = () => {
    setConfirmation(null);
    setFormError("");
    setDefectId("");
    setPhotoFile(null);
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoPreviewUrl("");
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setConfirmation(null);

    if (!locationId) {
      setFormError("Please select Building, Floor, and Room/Spot.");
      return;
    }
    if (!itemId) {
      setFormError("Please select a Utility System and Item.");
      return;
    }
    if (!defectId) {
      setFormError("Please select the observed Defect.");
      return;
    }
    if (!photoFile) {
      setFormError("Please attach a photo of the utility issue.");
      return;
    }

    const body = new FormData();
    body.append("location_id", locationId);
    body.append("item_id", itemId);
    body.append("defect_id", defectId);
    body.append("photo", photoFile);

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/create_report.php`, {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not submit ticket");
      }

      const locObj = options.locations.find((l) => String(l.location_id) === String(locationId));
      const floorObj = options.floors.find((f) => String(f.floor_id) === String(locObj?.floor_id));
      const bldgObj = options.buildings.find((b) => String(b.building_id) === String(floorObj?.building_id));
      const itemObj = options.items.find((i) => String(i.item_id) === String(itemId));

      setConfirmation({
        ticketNumber: data.ticket_number,
        urgencyName: data.urgency_name || selectedDefect?.urgency_name || "Pending",
        urgencyColor: data.urgency_color || selectedDefect?.urgency_color || "#475569",
        locationSummary: [bldgObj?.building_name, floorObj?.floor_name, locObj?.spot_name]
          .filter(Boolean)
          .join(" • "),
        issueSummary: `${itemObj?.item_name || ""} — ${selectedDefect?.defect_name || ""}`,
      });

      setPhotoFile(null);
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      setPhotoPreviewUrl("");
      setDefectId("");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUrgencyUpdate = async (reportId, urgencyId) => {
    setUpdatingId(reportId);
    setDashError("");
    try {
      const res = await fetch(`${API_BASE}/update_report.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_id: reportId,
          urgency_id: Number(urgencyId),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update urgency");
      await fetchReports();
    } catch (err) {
      setDashError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleCheckmarkToggle = async (report) => {
    const currentlyDone = String(report.status_name).toLowerCase() === "completed";
    setUpdatingId(report.report_id);
    setDashError("");
    try {
      const res = await fetch(`${API_BASE}/update_report.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          report_id: report.report_id,
          completed: !currentlyDone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update completion status");
      await fetchReports();
    } catch (err) {
      setDashError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesUrgency =
        urgencyFilter === "ALL" ||
        String(r.urgency_name).toLowerCase() === urgencyFilter.toLowerCase();
      const isDone = String(r.status_name).toLowerCase() === "completed";
      const matchesDone = showCompleted || !isDone;
      return matchesUrgency && matchesDone;
    });
  }, [reports, urgencyFilter, showCompleted]);

  const counts = useMemo(() => {
    const openCount = reports.filter((r) => String(r.status_name).toLowerCase() !== "completed").length;
    const highUrgentCount = reports.filter(
      (r) =>
        String(r.status_name).toLowerCase() !== "completed" &&
        String(r.urgency_name).toLowerCase() === "high"
    ).length;
    const doneCount = reports.filter((r) => String(r.status_name).toLowerCase() === "completed").length;
    return { openCount, highUrgentCount, doneCount };
  }, [reports]);

  return (
    <div className="lnu-page">
      <div className="lnu-container">
        <header className="lnu-header">
          <div>
            <div className="lnu-badge-row">
              <span className="lnu-system-tag">LNU-SAFE</span>
              <span className="lnu-sub-tag">Leyte Normal University</span>
            </div>
            <h1 className="lnu-title">LNU – Service Assistance &amp; Fault Escalation</h1>
            <p className="lnu-subtitle">
              Photo-backed campus utility reporting &amp; maintenance technician triage dashboard
            </p>
          </div>

          <nav className="lnu-nav-group" aria-label="Primary sections">
            <button
              type="button"
              onClick={() => setActiveTab("report")}
              className={`lnu-nav-btn ${activeTab === "report" ? "lnu-nav-btn--active" : ""}`}
            >
              Report Issue
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("dashboard")}
              className={`lnu-nav-btn ${activeTab === "dashboard" ? "lnu-nav-btn--active" : ""}`}
            >
              Technician Dashboard
            </button>
          </nav>
        </header>

        {activeTab === "report" && (
          <section className="lnu-card">
            <h2 className="lnu-section-title">Submit a Utility Repair Ticket</h2>

            {formError && <div className="lnu-alert-error">{formError}</div>}

            {confirmation ? (
              <div className="lnu-confirm-box">
                <div className="lnu-confirm-header">
                  <span className="lnu-ticket-pill">Ticket #{confirmation.ticketNumber}</span>
                  <span
                    className="lnu-urgency-pill"
                    style={{ backgroundColor: confirmation.urgencyColor }}
                  >
                    {confirmation.urgencyName} Urgency
                  </span>
                </div>
                <p className="lnu-confirm-text">
                  <strong>Thank you! Report sent to LNU Maintenance.</strong>
                </p>
                <p className="lnu-confirm-meta">
                  <strong>Location:</strong> {confirmation.locationSummary}
                  <br />
                  <strong>Issue:</strong> {confirmation.issueSummary}
                </p>
                <button type="button" onClick={resetFormForAnother} className="lnu-btn-primary">
                  Report Another Issue
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="lnu-form">
                <fieldset className="lnu-fieldset">
                  <legend className="lnu-legend">1. Select Location</legend>
                  <div className="lnu-grid-3">
                    <label className="lnu-label">
                      Building
                      <select
                        value={buildingId}
                        onChange={(e) => {
                          setBuildingId(e.target.value);
                          setFloorId("");
                          setLocationId("");
                        }}
                        className="lnu-select"
                      >
                        <option value="">-- Building --</option>
                        {options.buildings.map((b) => (
                          <option key={b.building_id} value={b.building_id}>
                            {b.building_name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lnu-label">
                      Floor
                      <select
                        value={floorId}
                        disabled={!buildingId}
                        onChange={(e) => {
                          setFloorId(e.target.value);
                          setLocationId("");
                        }}
                        className="lnu-select"
                      >
                        <option value="">-- Floor --</option>
                        {floorsForBuilding.map((f) => (
                          <option key={f.floor_id} value={f.floor_id}>
                            {f.floor_name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lnu-label">
                      Room / Spot
                      <select
                        value={locationId}
                        disabled={!floorId}
                        onChange={(e) => setLocationId(e.target.value)}
                        className="lnu-select"
                      >
                        <option value="">-- Spot --</option>
                        {locationsForFloor.map((l) => (
                          <option key={l.location_id} value={l.location_id}>
                            {l.spot_name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </fieldset>

                <fieldset className="lnu-fieldset">
                  <legend className="lnu-legend">2. Select Utility System, Item &amp; Defect</legend>
                  <div className="lnu-grid-3">
                    <label className="lnu-label">
                      System
                      <select
                        value={systemId}
                        onChange={(e) => {
                          setSystemId(e.target.value);
                          setItemId("");
                        }}
                        className="lnu-select"
                      >
                        <option value="">-- System --</option>
                        {options.systems.map((s) => (
                          <option key={s.system_id} value={s.system_id}>
                            {s.system_name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lnu-label">
                      Item
                      <select
                        value={itemId}
                        disabled={!systemId}
                        onChange={(e) => setItemId(e.target.value)}
                        className="lnu-select"
                      >
                        <option value="">-- Item --</option>
                        {itemsForSystem.map((i) => (
                          <option key={i.item_id} value={i.item_id}>
                            {i.item_name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="lnu-label">
                      Defect
                      <select
                        value={defectId}
                        onChange={(e) => setDefectId(e.target.value)}
                        className="lnu-select"
                      >
                        <option value="">-- Defect --</option>
                        {options.defects.map((d) => (
                          <option key={d.defect_id} value={d.defect_id}>
                            {d.defect_name} ({d.urgency_name})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {selectedDefect && (
                    <div className="lnu-auto-urgency-bar">
                      <span>Assigned Urgency Tag:</span>
                      <span
                        className="lnu-urgency-pill"
                        style={{ backgroundColor: selectedDefect.urgency_color }}
                      >
                        {selectedDefect.urgency_name}
                      </span>
                    </div>
                  )}
                </fieldset>

                <fieldset className="lnu-fieldset">
                  <legend className="lnu-legend">3. Attach Photo Proof</legend>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handlePhotoSelect}
                    className="lnu-file-input"
                  />
                  {photoPreviewUrl && (
                    <div className="lnu-preview-wrap">
                      <img
                        src={photoPreviewUrl}
                        alt="Attached utility issue preview"
                        className="lnu-preview-img"
                      />
                    </div>
                  )}
                </fieldset>

                <div className="lnu-submit-row">
                  <button type="submit" disabled={submitting} className="lnu-btn-primary">
                    {submitting ? "Submitting Ticket..." : "Submit Repair Ticket"}
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {activeTab === "dashboard" && (
          <section className="lnu-card">
            <div className="lnu-dash-header">
              <div>
                <h2 className="lnu-section-title">Maintenance &amp; Technician Queue</h2>
                <p className="lnu-dash-stats">
                  Active: <strong>{counts.openCount}</strong> • High Urgency:{" "}
                  <strong className="lnu-stat-high">{counts.highUrgentCount}</strong> • Completed:{" "}
                  <strong className="lnu-stat-done">{counts.doneCount}</strong>
                </p>
              </div>
              <button type="button" onClick={fetchReports} className="lnu-btn-secondary">
                Refresh Queue
              </button>
            </div>

            {dashError && <div className="lnu-alert-error">{dashError}</div>}

            <div className="lnu-filter-bar">
              <div className="lnu-filter-group">
                <span className="lnu-filter-label">Urgency:</span>
                {["ALL", "High", "Medium", "Low"].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setUrgencyFilter(lvl)}
                    className={`lnu-chip-btn ${urgencyFilter === lvl ? "lnu-chip-btn--active" : ""}`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <label className="lnu-checkbox-label">
                <input
                  type="checkbox"
                  checked={showCompleted}
                  onChange={(e) => setShowCompleted(e.target.checked)}
                />
                Show completed tickets
              </label>
            </div>

            {loadingReports ? (
              <p className="lnu-muted">Loading reports...</p>
            ) : filteredReports.length === 0 ? (
              <p className="lnu-muted">No utility tickets match the current filter.</p>
            ) : (
              <div className="lnu-table-wrap">
                <table className="lnu-table">
                  <thead>
                    <tr>
                      <th className="lnu-th">Done</th>
                      <th className="lnu-th">Ticket</th>
                      <th className="lnu-th">Photo</th>
                      <th className="lnu-th">Location</th>
                      <th className="lnu-th">System / Item / Defect</th>
                      <th className="lnu-th">Urgency Check</th>
                      <th className="lnu-th">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.map((report) => {
                      const isDone = String(report.status_name).toLowerCase() === "completed";
                      const photoUrl = report.photo_path ? `${API_BASE}/${report.photo_path}` : "";
                      const isBusy = updatingId === report.report_id;

                      return (
                        <tr
                          key={report.report_id}
                          className={`lnu-tr ${isDone ? "lnu-tr--done" : ""}`}
                        >
                          <td className="lnu-td">
                            <input
                              type="checkbox"
                              checked={isDone}
                              disabled={isBusy}
                              onChange={() => handleCheckmarkToggle(report)}
                              aria-label={`Mark ticket ${report.ticket_number} as ${isDone ? "open" : "completed"}`}
                              className="lnu-done-checkbox"
                            />
                          </td>

                          <td className="lnu-td">
                            <div className="lnu-ticket-code">{report.ticket_number}</div>
                            <div className="lnu-date-text">
                              {new Date(report.date_submitted).toLocaleString()}
                            </div>
                          </td>

                          <td className="lnu-td">
                            {photoUrl ? (
                              <button
                                type="button"
                                onClick={() => setLightboxPhoto({ url: photoUrl, code: report.ticket_number })}
                                className="lnu-thumb-btn"
                                title="View full photo"
                              >
                                <img
                                  src={photoUrl}
                                  alt={`Photo for ${report.ticket_number}`}
                                  className="lnu-thumb-img"
                                />
                              </button>
                            ) : (
                              <span className="lnu-muted">No photo</span>
                            )}
                          </td>

                          <td className="lnu-td">
                            <strong>{report.building_name}</strong> • {report.floor_name}
                            <div className="lnu-spot-text">{report.spot_name}</div>
                          </td>

                          <td className="lnu-td">
                            <div>
                              <strong>{report.item_name}</strong>{" "}
                              <span className="lnu-sys-tag">({report.system_name})</span>
                            </div>
                            <div className="lnu-defect-text">{report.defect_name}</div>
                          </td>

                          <td className="lnu-td">
                            <select
                              value={report.urgency_id}
                              disabled={isBusy}
                              onChange={(e) => handleUrgencyUpdate(report.report_id, e.target.value)}
                              aria-label={`Urgency level for ${report.ticket_number}`}
                              className="lnu-urgency-select"
                              style={{ borderColor: report.urgency_color || "#cbd5e1" }}
                            >
                              {options.urgencies.map((u) => (
                                <option key={u.urgency_id} value={u.urgency_id}>
                                  {u.urgency_name}
                                </option>
                              ))}
                            </select>
                          </td>

                          <td className="lnu-td">
                            <span
                              className={`lnu-status-badge ${
                                isDone ? "lnu-status-badge--done" : "lnu-status-badge--open"
                              }`}
                            >
                              {isDone ? "✓ Completed" : report.status_name}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPhoto(null)}
          className="lnu-lightbox-backdrop"
        >
          <div onClick={(e) => e.stopPropagation()} className="lnu-lightbox-card">
            <div className="lnu-lightbox-header">
              <strong>Photo Evidence — {lightboxPhoto.code}</strong>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="lnu-btn-secondary"
              >
                Close
              </button>
            </div>
            <img src={lightboxPhoto.url} alt={lightboxPhoto.code} className="lnu-lightbox-img" />
          </div>
        </div>
      )}
    </div>
  );
}