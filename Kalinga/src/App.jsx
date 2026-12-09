import { useState, useEffect } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";

import Header from "./assets/Components/Header";
import Feauture from "./assets/Components/Feauture";
import Login from "./assets/Login";
import Helpdesk from "./assets/Helpdesk";

// Guidance Counselor Pages
import Dashboard from "./assets/Dashboard";
import Appointment from "./assets/Appointment";
import Cases from "./assets/Cases";
import Forms from "./assets/Forms";
import Learners from "./assets/Learners";
import Records from "./assets/Records";
import Settings from "./assets/Settings";

// Teacher (Class Adviser) Navigation & Pages
import TeacherNavigate from "./assets/Teacher/Navigate";
import Callslips from "./assets/Teacher/Callslips";
import Overview from "./assets/Teacher/Overview";
import Referpupil from "./assets/Teacher/Referpupil";
import Referalprog from "./assets/Teacher/Referalprog";

const USE_BACKEND = false;
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

// Temporary dummy accounts for frontend testing (ignored once USE_BACKEND = true)
const DUMMY_ACCOUNTS = [
  {
    username: "guidance",
    password: "guidance123",
    user: { id: "usr-1", name: "Ms. Elena Reyes", role: "Guidance Counselor" },
    redirect: "/dashboard",
  },
  {
    username: "teacher",
    password: "teacher123",
    user: { id: "usr-2", name: "Teacher Cruz", role: "Class adviser" },
    redirect: "/teacher/refer-pupil",
  },
];

async function apiRequest(path, options = {}) {
  const token = sessionStorage.getItem("kalinga-token");
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Request failed. Please try again.");
  }
  return data;
}

export default function App() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem("kalinga-user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      sessionStorage.removeItem("kalinga-user");
      return null;
    }
  });

  const [learners, setLearners] = useState([]);
  const [selectedLearner, setSelectedLearner] = useState(null);
  const [conferences, setConferences] = useState([]);
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    if (!user || !USE_BACKEND) return;

    let ignore = false;
    async function loadInitialData() {
      try {
        const [learnersRes, appointmentsRes, noticesRes] = await Promise.all([
          apiRequest("/learners"),
          apiRequest("/appointments"),
          apiRequest("/notices"),
        ]);
        if (!ignore) {
          setLearners(learnersRes.data ?? learnersRes);
          setConferences(appointmentsRes.data ?? appointmentsRes);
          setNotices(noticesRes.data ?? noticesRes);
        }
      } catch (err) {
        console.error("Failed to load initial Kalinga data:", err);
      }
    }

    loadInitialData();
    return () => {
      ignore = true;
    };
  }, [user]);

  async function handleLogin({ identifier, password }) {
    const id = identifier.trim();
    if (!id || !password.trim()) {
      throw new Error("Please enter both a username and a password.");
    }

    if (!USE_BACKEND) {
      const match = DUMMY_ACCOUNTS.find(
        (acc) => acc.username.toLowerCase() === id.toLowerCase() && acc.password === password
      );

      if (!match) {
        throw new Error(
          "Invalid credentials. Use guidance / guidance123 or teacher / teacher123."
        );
      }

      sessionStorage.setItem("kalinga-user", JSON.stringify(match.user));
      setUser(match.user);
      navigate(match.redirect);
      return;
    }

    const res = await apiRequest("/login", {
      method: "POST",
      body: JSON.stringify({ identifier: id, password }),
    });

    if (res.token) sessionStorage.setItem("kalinga-token", res.token);
    sessionStorage.setItem("kalinga-user", JSON.stringify(res.user));
    setUser(res.user);
    navigate(res.user?.role === "Class adviser" ? "/teacher/refer-pupil" : "/dashboard");
  }

  async function handleLogout() {
    if (USE_BACKEND) {
      try {
        await apiRequest("/logout", { method: "POST" });
      } catch {
      }
    }
    setUser(null);
    setLearners([]);
    setConferences([]);
    setNotices([]);
    sessionStorage.removeItem("kalinga-user");
    sessionStorage.removeItem("kalinga-token");
    navigate("/");
  }

  async function handleAddLearner(newLearner) {
    if (!USE_BACKEND) {
      const created = {
        ...newLearner,
        id: `lrn-${Date.now()}`,
        adviser: user?.role === "Class adviser" ? user.name : newLearner.adviser || "",
      };
      setLearners((prev) => [created, ...prev]);
      return;
    }

    const res = await apiRequest("/learners", {
      method: "POST",
      body: JSON.stringify(newLearner),
    });
    setLearners((prev) => [res.data ?? res, ...prev]);
  }

  async function handleSaveObservation({ learnerId, schoolYear, note, date }) {
    if (!USE_BACKEND) {
      setLearners((prev) =>
        prev.map((l) =>
          l.id === learnerId
            ? {
                ...l,
                observations: [{ id: `obs-${Date.now()}`, date, note }, ...(l.observations || [])],
              }
            : l
        )
      );
      return;
    }

    const res = await apiRequest(`/learners/${learnerId}/observations`, {
      method: "POST",
      body: JSON.stringify({ schoolYear, note, date }),
    });
    const savedObs = res.data ?? res;

    setLearners((prev) =>
      prev.map((l) =>
        l.id === learnerId
          ? { ...l, observations: [savedObs, ...(l.observations || [])] }
          : l
      )
    );
  }

  function handleScheduleFromLearner(learner) {
    setSelectedLearner(learner);
    navigate("/appointments");
  }

  async function handleScheduleParent(payload) {
    if (!USE_BACKEND) {
      const channel = payload.channel || "Email";
      const provider = channel === "SMS" ? "Twilio" : "SMTP2GO";
      const newConference = { id: `conf-${Date.now()}`, ...payload, channel, status: "Delivered" };
      const callSlipText =
        payload.language === "Filipino"
          ? `San Roque ES Guidance: Call slip para kay ${payload.learnerName}. Mangyaring dumalo sa ${payload.type.toLowerCase()} sa ${payload.displayDate}, ${payload.time}, ${payload.venue}. Kumpirmahin sa Parent Portal.`
          : `San Roque ES Guidance: Call slip for ${payload.learnerName}. Please attend a ${payload.type.toLowerCase()} on ${payload.displayDate} at ${payload.time}, ${payload.venue}. Confirm in the Parent Portal.`;

      const singleNotice = {
        id: `not-${Date.now()}`,
        schoolYear: payload.schoolYear,
        channel,
        status: "Sent",
        provider,
        learnerName: payload.learnerName,
        timestamp: "Just now",
        message: callSlipText,
      };

      setConferences((prev) => [newConference, ...prev]);
      setNotices((prev) => [singleNotice, ...prev]);
      return;
    }

    const res = await apiRequest("/appointments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res.conference) setConferences((prev) => [res.conference, ...prev]);
    if (res.notice) setNotices((prev) => [res.notice, ...prev]);
  }

  async function handleSendReminder(conf) {
    if (!USE_BACKEND) {
      const learnerName = conf.learnerName || conf.learner;
      const channel = conf.channel || "Email";
      const provider = channel === "SMS" ? "Twilio" : "SMTP2GO";
      const singleReminder = {
        id: `rem-${Date.now()}`,
        schoolYear: conf.schoolYear,
        channel,
        status: "Sent",
        provider,
        learnerName,
        timestamp: "Just now",
        message: `San Roque ES Guidance: Reminder. ${conf.type} for ${learnerName} on ${conf.displayDate} at ${conf.time}, ${conf.venue}. Please confirm in the Parent Portal.`,
      };
      setNotices((prev) => [singleReminder, ...prev]);
      return;
    }

    const res = await apiRequest(`/appointments/${conf.id}/remind`, {
      method: "POST",
      body: JSON.stringify({ channel: conf.channel }),
    });
    setNotices((prev) => [res.notice ?? res.data ?? res, ...prev]);
  }

  const isTeacher = user?.role === "Class adviser";

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Header user={user} onLogout={handleLogout} />
      {user && (isTeacher ? <TeacherNavigate /> : <Feauture />)}

      <main className="flex-1">
        {!user ? (
          <Routes>
            <Route
              path="/"
              element={
                <Login onLogin={handleLogin} onChatToCounselor={() => navigate("/helpdesk")} />
              }
            />
            <Route path="/helpdesk" element={<Helpdesk />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        ) : isTeacher ? (
          <Routes>
            <Route
              path="/teacher/refer-pupil"
              element={<Referpupil user={user} learners={learners} onAddLearner={handleAddLearner} />}
            />
            <Route
              path="/teacher/overview"
              element={<Overview user={user} learners={learners} conferences={conferences} />}
            />
            <Route
              path="/teacher/referral-progress"
              element={<Referalprog user={user} learners={learners} />}
            />
            <Route
              path="/teacher/call-slips"
              element={<Callslips user={user} conferences={conferences} />}
            />
            <Route path="*" element={<Navigate to="/teacher/refer-pupil" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route
              path="/dashboard"
              element={<Dashboard user={user} learners={learners} conferences={conferences} />}
            />
            <Route
              path="/appointments"
              element={
                <Appointment
                  user={user}
                  learners={learners}
                  selectedLearner={selectedLearner}
                  conferences={conferences}
                  notices={notices}
                  onScheduleParent={handleScheduleParent}
                  onSendReminder={handleSendReminder}
                />
              }
            />
            <Route path="/cases" element={<Cases user={user} learners={learners} />} />
            <Route path="/forms" element={<Forms user={user} />} />
            <Route path="/helpdesk" element={<Helpdesk user={user} />} />
            <Route
              path="/learners"
              element={
                <Learners
                  user={user}
                  learners={learners}
                  onAddLearner={handleAddLearner}
                  onSaveObservation={handleSaveObservation}
                  onScheduleLearner={handleScheduleFromLearner}
                />
              }
            />
            <Route path="/records" element={<Records user={user} />} />
            <Route path="/settings" element={<Settings user={user} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        )}
      </main>
    </div>
  );
}