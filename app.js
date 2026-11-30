/* Smart Student Hub — app logic (React). React comes from js/react.min.js; data is saved in this browser (localStorage). */
(() => {
  const { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } = React;
  const { createRoot } = ReactDOM;
  const KEY = "smart-student-hub-v2";
  const OLD = "smart-student-hub-v1";
  const read = (k) => {
    try {
      const r = localStorage.getItem(k);
      return r ? JSON.parse(r) : null;
    } catch (e) {
      return null;
    }
  };
  const write = (d) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
      return true;
    } catch (e) {
      return false;
    }
  };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => {
    const [y, m, d] = String(s || "").split("-").map(Number);
    return new Date(y || 2e3, (m || 1) - 1, d || 1);
  };
  const today = () => iso(/* @__PURE__ */ new Date());
  const addDays = (s, n) => {
    const d = parse(s);
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const diff = (a, b) => Math.round((parse(a) - parse(b)) / 864e5);
  const wd = (s) => (parse(s).getDay() + 6) % 7;
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const DAYS_L = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const mins = (t) => {
    const [h, m] = String(t || "0:0").split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const hhmm = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
  const nowMin = () => {
    const d = /* @__PURE__ */ new Date();
    return d.getHours() * 60 + d.getMinutes();
  };
  const fmtD = (s, o = { weekday: "short", day: "numeric", month: "short" }) => parse(s).toLocaleDateString(void 0, o);
  const fmtH = (m) => {
    m = Math.round(m || 0);
    const h = Math.floor(m / 60), r = m % 60;
    return h ? `${h}h${r ? ` ${pad(r)}` : ""}` : `${r}m`;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const COLORS = ["#3d34d9", "#e4462f", "#0e9467", "#d97706", "#c026d3", "#0284c7", "#65a30d", "#db2777", "#475569", "#7c3aed", "#0d9488", "#b45309"];
  const ws = (s, start) => addDays(s, -((wd(s) - start + 7) % 7));
  const order = (start) => [0, 1, 2, 3, 4, 5, 6].map((i) => (start + i) % 7);
  const relDue = (due) => {
    const n = diff(due, today());
    if (n < 0) return [`${-n}d overdue`, "late"];
    if (n === 0) return ["Today", "late"];
    if (n === 1) return ["Tomorrow", "soon"];
    if (n <= 3) return [`In ${n} days`, "soon"];
    if (n < 7) return [DAYS_L[wd(due)], ""];
    return [fmtD(due, { day: "numeric", month: "short" }), ""];
  };
  const PRI = { high: "High", med: "Medium", low: "Low" };
  const STATUS = [["todo", "To do"], ["doing", "In progress"], ["done", "Done"]];
  const KINDS = ["Lecture", "Tutorial", "Lab", "Seminar"];
  const KIND_L = { Lecture: "Lecture (Cours)", Tutorial: "Tutorial (TD)", Lab: "Lab (TP)", Seminar: "Seminar" };
  const KIND_S = { Lecture: "Cours", Tutorial: "TD", Lab: "TP", Seminar: "Seminar" };
  const SEMS = ["S1", "S2", "S3", "S4", "S5", "S6", "M1 S1", "M1 S2", "M2 S3", "M2 S4"];
  const CS_TEMPLATES = [
    ["Algorithms & Data Structures", "ASD", 3, 6],
    ["Object-Oriented Programming", "OOP", 3, 5],
    ["Databases", "BD", 3, 5],
    ["Operating Systems", "OS", 3, 5],
    ["Computer Networks", "NET", 3, 5],
    ["Computer Architecture", "ARCHI", 3, 5],
    ["Theory of Languages", "TL", 2, 4],
    ["Compilation", "COMP", 3, 5],
    ["Software Engineering", "GL", 3, 5],
    ["Web Development", "WEB", 2, 4],
    ["Artificial Intelligence", "AI", 3, 5],
    ["Machine Learning", "ML", 3, 5],
    ["Computer Security", "SEC", 2, 4],
    ["Graph Theory", "GRAPH", 2, 4],
    ["Discrete Mathematics", "DM", 2, 4],
    ["Linear Algebra", "ALG", 3, 5],
    ["Mathematical Analysis", "ANA", 3, 5],
    ["Probability & Statistics", "PROBA", 2, 4],
    ["Numerical Methods", "NUM", 2, 4],
    ["Mobile Development", "MOB", 2, 4],
    ["Information Systems", "SI", 2, 4],
    ["Distributed Systems", "DS", 3, 5],
    ["Cloud Computing", "CLOUD", 2, 4],
    ["English", "ENG", 1, 1],
    ["Entrepreneurship", "ENT", 1, 1]
  ];
  const codeOf = (n) => {
    const w = String(n || "").split(/[\s&,/()-]+/).filter((x) => x.length > 2 || /^[A-Z0-9]+$/.test(x));
    return (w.length > 1 ? w.map((x) => x[0]).join("") : String(n || "").slice(0, 4)).toUpperCase().slice(0, 6);
  };
  function newModule(name, d) {
    const tp = CS_TEMPLATES.find((x) => x[0].toLowerCase() === name.trim().toLowerCase());
    return { id: uid(), name: name.trim(), code: tp ? tp[1] : codeOf(name), color: COLORS[d.subjects.length % COLORS.length], coef: tp ? tp[2] : 1, credits: tp ? tp[3] : 0, semester: d.settings.semester || "S1", teacher: "", email: "", examW: 60, links: [], archived: false };
  }
  const liveClasses = (d) => {
    const a = new Set(d.subjects.filter((s) => !s.archived).map((s) => s.id));
    return d.classes.filter((c) => a.has(c.subj));
  };
  const firstMod = (d) => (d.subjects.find((s) => !s.archived && s.semester === d.settings.semester) || d.subjects.find((s) => !s.archived))?.id || "";
  function qaOf(body) {
    let inC = false;
    const r = [];
    String(body || "").split("\n").forEach((l) => {
      if (/^\s*```/.test(l)) {
        inC = !inC;
        return;
      }
      if (inC || !/\s::\s/.test(l) || /^\s*[-*]\s\[/.test(l)) return;
      const [a, ...b] = l.split(/\s::\s/);
      if (a.trim() && b.join(" :: ").trim()) r.push({ q: a.trim(), a: b.join(" :: ").trim() });
    });
    return r;
  }
  const ModCtx = React.createContext({ mods: [], add: () => "" });
  const INTERVAL = [0, 1, 2, 4, 8, 16, 32];
  const reduced = () => {
    try {
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) {
      return false;
    }
  };
  function confetti(x = innerWidth / 2, y = innerHeight / 3, n = 90) {
    if (reduced()) return;
    const c = document.createElement("canvas");
    c.width = innerWidth;
    c.height = innerHeight;
    Object.assign(c.style, { position: "fixed", inset: 0, pointerEvents: "none", zIndex: 70 });
    document.body.appendChild(c);
    const g = c.getContext("2d");
    const cols = ["#ffb627", "#3d34d9", "#e4462f", "#0e9467", "#c026d3", "#0284c7"];
    const P2 = [...Array(n)].map(() => ({ x, y, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 4, c: cols[Math.floor(Math.random() * cols.length)], a: Math.random() * 6, s: (Math.random() - 0.5) * 0.3 }));
    let t = 0;
    const step = () => {
      t++;
      g.clearRect(0, 0, c.width, c.height);
      P2.forEach((p) => {
        p.vy += 0.35;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.a += p.s;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.a);
        g.globalAlpha = Math.max(0, 1 - t / 110);
        g.fillStyle = p.c;
        g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        g.restore();
      });
      if (t < 110) requestAnimationFrame(step);
      else c.remove();
    };
    step();
  }
  let AC = null;
  const primeAudio = () => {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === "suspended") AC.resume();
    } catch (e) {
    }
  };
  const chime = () => {
    try {
      if (!AC) return;
      [660, 880, 1320].forEach((f, i) => {
        const o = AC.createOscillator(), g = AC.createGain();
        o.frequency.value = f;
        o.type = "sine";
        const t = AC.currentTime + i * 0.18;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.02);
        g.gain.exponentialRampToValueAtTime(1e-3, t + 0.9);
        o.connect(g).connect(AC.destination);
        o.start(t);
        o.stop(t + 1);
      });
    } catch (e) {
    }
  };
  const DEF_SET = { name: "", goal: 15, weekStart: 0, pomo: 25, brk: 5, longBrk: 15, scale: 20, sound: true, semester: "S1", program: "" };
  function normalize(d) {
    d = d && typeof d === "object" ? d : {};
    const A = (k) => Array.isArray(d[k]) ? d[k] : [];
    const settings = { ...DEF_SET, ...d.settings || {} };
    const subjects = (A("subjects").length ? A("subjects") : [{ id: uid(), name: "General", color: COLORS[0] }]).map((s) => ({ coef: 1, credits: 0, semester: settings.semester, code: codeOf(s.name), teacher: "", email: "", examW: 60, links: [], archived: false, ...s }));
    return {
      v: 3,
      sample: !!d.sample,
      settings,
      subjects,
      classes: A("classes").map((c) => ({ kind: "Lecture", ...c, day: Number(c.day) || 0 })),
      tasks: A("tasks").map((t) => ({ priority: "med", subtasks: [], notes: "", ...t, status: t.status || (t.done ? "done" : "todo") })),
      exams: A("exams").map((x) => ({ topics: [], ...x })),
      notes: A("notes"),
      cards: A("cards"),
      sessions: A("sessions"),
      grades: A("grades").map((g) => ({ kind: "cc", ...g })),
      stats: { reviews: 0, ...d.stats || {} },
      timer: { mode: "focus", subj: "", task: "", startedAt: null, acc: 0, cycle: 0, ...d.timer || {} }
    };
  }
  function rng(seed2) {
    let s = seed2;
    return () => (s = s * 16807 % 2147483647) / 2147483647;
  }
  function seed() {
    const t = today(), r = rng(7);
    const M = (name, code, c, coef, credits, teacher, email, examW, semester = "S3", archived = false, links = []) => ({ id: uid(), name, code, color: COLORS[c], coef, credits, teacher, email, examW, semester, archived, links: links.map(([tt, u]) => ({ id: uid(), t: tt, u })) });
    const S = [
      M("Algorithms & Data Structures", "ASD", 0, 3, 6, "Dr. K. Benali", "k.benali@univ.example", 60, "S3", false, [["VisuAlgo \u2014 see algorithms animate", "https://visualgo.net"], ["Big-O cheat sheet", "https://www.bigocheatsheet.com"]]),
      M("Object-Oriented Programming (Java)", "OOP", 1, 3, 5, "Dr. S. Haddad", "s.haddad@univ.example", 60, "S3", false, [["Java documentation", "https://docs.oracle.com/en/java/"]]),
      M("Operating Systems", "OS", 2, 3, 5, "Pr. M. Cherif", "", 60, "S3", false, [["OSTEP \u2014 free OS textbook", "https://pages.cs.wisc.edu/~remzi/OSTEP/"]]),
      M("Computer Architecture", "ARCHI", 3, 3, 5, "Dr. N. Amrani", "", 60),
      M("Theory of Languages", "TL", 4, 2, 4, "Dr. L. Meziane", "", 60),
      M("Probability & Statistics", "PROBA", 5, 2, 4, "Dr. F. Saadi", "", 60),
      M("English", "ENG", 6, 1, 1, "Ms. R. Toumi", "", 50)
    ];
    const OLD2 = [M("Introduction to Programming (C)", "PROG", 9, 3, 6, "Dr. K. Benali", "", 60, "S2", true), M("Discrete Mathematics", "DM", 10, 2, 4, "Dr. A. Rahmani", "", 60, "S2", true), M("Linear Algebra", "ALG", 11, 3, 5, "Dr. H. Kaci", "", 60, "S2", true)];
    const [asd, oop, os, arc, tl, pr, en] = S.map((s) => s.id);
    const [pg, dm, alg] = OLD2.map((s) => s.id);
    const C = (subj, day, start, end, room, kind = "Lecture") => ({ id: uid(), subj, day, start, end, room, kind });
    const L = (a) => a.map(([x, done]) => ({ id: uid(), t: x, done }));
    const T = (title, subj, d, priority, status, subtasks = [], notes = "") => ({ id: uid(), title, subj, due: addDays(t, d), priority, status, subtasks: L(subtasks), notes, doneAt: status === "done" ? addDays(t, -1) : null });
    const sessions = [];
    for (let i = 1; i <= 110; i++) {
      if (r() < 0.3) continue;
      const n = r() < 0.45 ? 2 : 1;
      for (let k = 0; k < n; k++) sessions.push({ id: uid(), subj: S[Math.floor(r() * S.length)].id, date: addDays(t, -i), minutes: [25, 25, 30, 45, 50, 60, 75, 90][Math.floor(r() * 8)] });
    }
    sessions.push({ id: uid(), subj: asd, date: t, minutes: 50 });
    const G = (subj, name, score, max, weight, kind = "cc") => ({ id: uid(), subj, name, score, max, weight, kind });
    const cards = [
      [asd, "Time complexity of binary search", "O(log n)"],
      [asd, "Order of a stack", "LIFO \u2014 last in, first out"],
      [asd, "Order of a queue", "FIFO \u2014 first in, first out"],
      [asd, "Average complexity of quicksort", "O(n log n)"],
      [asd, "Height of a balanced BST with n nodes", "O(log n)"],
      [os, "What does a context switch save?", "The registers and program counter of the running process, in its PCB"],
      [os, "Key parameter of Round Robin scheduling", "The time quantum"],
      [os, "The four conditions for deadlock", "Mutual exclusion, hold and wait, no preemption, circular wait"],
      [arc, "Two\u2019s complement of 0101 (4 bits)", "1011"],
      [arc, "IEEE 754 single precision layout", "32 bits: 1 sign, 8 exponent, 23 mantissa"],
      [tl, "Which languages do finite automata recognise?", "Regular languages"],
      [tl, "What is the pumping lemma used for?", "Proving that a language is not regular"],
      [oop, "Java keyword to inherit from a class", "extends"],
      [oop, "Interface vs abstract class", "A class can implement many interfaces but extend only one class; an abstract class can hold state and code"],
      [pr, "P(A \u222A B)", "P(A) + P(B) \u2212 P(A \u2229 B)"],
      [pr, "Expected value of a fair six-sided die", "3.5"],
      [en, "\u201CBottleneck\u201D in a system means\u2026", "The part that limits overall performance"]
    ].map(([subj, q, a], i) => ({ id: uid(), subj, q, a, box: i % 3 === 0 ? 3 : 1, due: i % 4 === 0 ? addDays(t, 3) : t }));
    return normalize({
      sample: true,
      settings: { ...DEF_SET, name: "Amina", goal: 20, weekStart: 6, semester: "S3", program: "L2 Computer Science" },
      subjects: [...S, ...OLD2],
      classes: [
        C(asd, 6, "08:00", "09:30", "Amphi A"),
        C(os, 6, "09:40", "11:10", "Amphi A"),
        C(en, 6, "13:00", "14:30", "Room 12", "Tutorial"),
        C(asd, 0, "08:00", "09:30", "Room 05", "Tutorial"),
        C(oop, 0, "09:40", "11:10", "Lab 3", "Lab"),
        C(pr, 0, "13:00", "14:30", "Amphi B"),
        C(arc, 1, "08:00", "09:30", "Amphi B"),
        C(tl, 1, "09:40", "11:10", "Amphi C"),
        C(os, 1, "13:00", "14:30", "Lab 1", "Lab"),
        C(oop, 2, "08:00", "09:30", "Amphi A"),
        C(asd, 2, "09:40", "11:10", "Lab 2", "Lab"),
        C(pr, 2, "11:20", "12:50", "Room 07", "Tutorial"),
        C(arc, 3, "08:00", "09:30", "Room 03", "Tutorial"),
        C(tl, 3, "09:40", "11:10", "Room 04", "Tutorial")
      ],
      tasks: [
        T("TP3: linked list in C", asd, 2, "high", "doing", [["insert & delete", true], ["reverse the list", false], ["check leaks with valgrind", false]]),
        T("OOP project \u2014 library manager in Java", oop, 12, "high", "doing", [["UML class diagram", true], ["Book and Member classes", true], ["Borrowing logic", false], ["Swing GUI", false], ["Short report", false]]),
        T("OS lab: scheduling simulator (FCFS, SJF, RR)", os, 5, "med", "todo", [["FCFS", false], ["SJF", false], ["Round Robin", false], ["Gantt chart output", false]]),
        T("Exercise sheet 4 \u2014 finite automata", tl, 3, "med", "todo"),
        T("ARCHI tutorial: IEEE 754 conversions", arc, 1, "med", "todo"),
        T("Probability exercise series 3", pr, -1, "high", "todo"),
        T("English talk: a tech topic you like", en, 9, "low", "todo"),
        T("Push TP2 to GitHub", asd, -2, "low", "done"),
        T("Install JDK 21 and IntelliJ", oop, -4, "low", "done")
      ],
      exams: [
        { id: uid(), subj: asd, title: "Midterm \u2014 Algorithms & Data Structures", date: addDays(t, 6), time: "08:30", place: "Amphi A", topics: L([["Complexity", true], ["Recursion", true], ["Linked lists", false], ["Stacks & queues", false], ["Binary trees", false]]) },
        { id: uid(), subj: tl, title: "Test \u2014 automata", date: addDays(t, 4), time: "09:40", place: "Room 04", topics: L([["Regular expressions", true], ["DFA", true], ["NFA \u2192 DFA", false], ["Minimisation", false]]) },
        { id: uid(), subj: os, title: "Exam \u2014 Operating Systems", date: addDays(t, 13), time: "10:00", place: "Amphi A", topics: L([["Processes", true], ["Scheduling", false], ["Synchronisation", false], ["Memory management", false]]) },
        { id: uid(), subj: arc, title: "Final \u2014 Computer Architecture", date: addDays(t, 20), time: "08:30", place: "Amphi B", topics: L([["Number systems", true], ["Logic gates", true], ["Combinational circuits", false], ["Sequential circuits", false], ["MIPS basics", false]]) },
        { id: uid(), subj: en, title: "Oral exam", date: addDays(t, -9), time: "11:00", place: "Room 12", topics: [] }
      ],
      notes: [
        { id: uid(), title: "Big-O cheat sheet", subj: asd, pinned: true, updated: Date.now(), body: "# Big-O cheat sheet\n\n## Common complexities\n- `O(1)` \u2014 array access\n- `O(log n)` \u2014 binary search\n- `O(n)` \u2014 linear scan\n- `O(n log n)` \u2014 merge sort, heap sort\n- `O(n\xB2)` \u2014 bubble and insertion sort\n\n## Binary search in C\n```\nint search(int a[], int n, int x) {\n    int lo = 0, hi = n - 1;\n    while (lo <= hi) {\n        int mid = lo + (hi - lo) / 2;\n        if (a[mid] == x) return mid;\n        if (a[mid] < x) lo = mid + 1; else hi = mid - 1;\n    }\n    return -1;\n}\n```\n\n## Flashcards\nWorst case of quicksort :: O(n\xB2), when the pivot is always the smallest or largest\nWhy write lo + (hi - lo) / 2? :: It avoids integer overflow of lo + hi" },
        { id: uid(), title: "OOP pillars in Java", subj: oop, pinned: false, updated: Date.now() - 36e5 * 5, body: "## The four pillars\n1. **Encapsulation** \u2014 private fields, public methods\n2. **Abstraction** \u2014 abstract classes and interfaces\n3. **Inheritance** \u2014 `extends`\n4. **Polymorphism** \u2014 overriding, dynamic dispatch\n\n```\nabstract class Shape {\n    abstract double area();\n}\nclass Circle extends Shape {\n    private double r;\n    Circle(double r) { this.r = r; }\n    double area() { return Math.PI * r * r; }\n}\n```\n\nFour pillars of OOP :: Encapsulation, abstraction, inheritance, polymorphism" },
        { id: uid(), title: "Process states", subj: os, pinned: false, updated: Date.now() - 864e5, body: "## Five-state model\n1. New\n2. Ready\n3. Running\n4. Waiting (blocked)\n5. Terminated\n\n- [x] Read chapter 3\n- [ ] Draw the state diagram\n\nWhat moves a process from Running to Ready? :: A timer interrupt (preemption)\nWhat is a PCB? :: Process Control Block \u2014 the kernel\u2019s record of a process" },
        { id: uid(), title: "Subset construction (NFA \u2192 DFA)", subj: tl, pinned: false, updated: Date.now() - 2 * 864e5, body: "Each DFA state is a **set** of NFA states.\n\n1. Start with the \u03B5-closure of the start state\n2. For each symbol, compute move + \u03B5-closure\n3. A DFA state is final if it contains an NFA final state\n\n==Worst case: 2\u207F states==\n\nMax DFA states from an NFA with n states :: 2\u207F" }
      ],
      cards,
      sessions,
      grades: [
        G(asd, "TD test", 14, 20, 1),
        G(asd, "TP mark", 16, 20, 1),
        G(oop, "TP average", 15.5, 20, 2),
        G(oop, "Quiz 1", 12, 20, 1),
        G(os, "TP 1", 13, 20, 1),
        G(arc, "TD test", 11, 20, 1),
        G(tl, "Test 1", 9.5, 20, 1),
        G(pr, "TD participation", 12, 20, 1),
        G(en, "Oral exam", 15, 20, 1, "exam"),
        G(en, "Homework", 14, 20, 1),
        G(pg, "TP average", 15, 20, 1),
        G(pg, "Final exam", 13, 20, 1, "exam"),
        G(dm, "TD average", 11, 20, 1),
        G(dm, "Final exam", 8.5, 20, 1, "exam"),
        G(alg, "TD average", 12, 20, 1),
        G(alg, "Final exam", 10.5, 20, 1, "exam")
      ],
      stats: { reviews: 64 },
      timer: { mode: "focus", subj: asd, task: "", startedAt: null, acc: 0, cycle: 1 }
    });
  }
  const blank = () => normalize({ settings: { ...DEF_SET }, subjects: [{ id: uid(), name: "General", color: COLORS[0], coef: 1 }] });
  function initial() {
    const d = read(KEY);
    if (d && (d.v === 2 || d.v === 3)) return d.v === 2 && d.sample ? seed() : normalize(d);
    const o = read(OLD);
    if (o && o.v === 1) {
      const n = normalize({ ...o, sample: o.sample });
      n.timer = { ...n.timer, startedAt: null, acc: 0 };
      return n;
    }
    return seed();
  }
  const sumMin = (a) => a.reduce((s, x) => s + (Number(x.minutes) || 0), 0);
  function streakOf(sessions) {
    const set = new Set(sessions.map((s) => s.date));
    let d = today(), n = 0;
    if (!set.has(d)) d = addDays(d, -1);
    while (set.has(d) && n < 999) {
      n++;
      d = addDays(d, -1);
    }
    return n;
  }
  function xpOf(d) {
    return d.tasks.filter((t) => t.status === "done").length * 20 + Math.round(sumMin(d.sessions)) + (d.stats.reviews || 0) * 2 + d.notes.length * 5 + d.exams.reduce((a, x) => a + x.topics.filter((t) => t.done).length * 10, 0);
  }
  const cum = (k) => 50 * k * (k + 1);
  function levelOf(xp) {
    let L = 1;
    while (cum(L) <= xp) L++;
    const lo = cum(L - 1), hi = cum(L);
    return { L, into: xp - lo, need: hi - lo, pct: (xp - lo) / (hi - lo) * 100 };
  }
  const TITLES = ["Freshman", "Learner", "Scholar", "Achiever", "Strategist", "Expert", "Mastermind", "Sage", "Legend"];
  const titleOf = (L) => TITLES[Math.min(TITLES.length - 1, Math.floor((L - 1) / 2))];
  const norm = (g, scale) => Number(g.max) > 0 ? Number(g.score) / Number(g.max) * scale : 0;
  function wavg(gs, sc) {
    const w = gs.reduce((a, x) => a + (Number(x.weight) || 0), 0);
    return w ? gs.reduce((a, x) => a + norm(x, sc) * (Number(x.weight) || 0), 0) / w : null;
  }
  function modAvg(d, m) {
    const sc = d.settings.scale;
    const g = d.grades.filter((x) => x.subj === m.id);
    const E = wavg(g.filter((x) => x.kind === "exam"), sc), C = wavg(g.filter((x) => x.kind !== "exam"), sc);
    const e = clamp(Number(m.examW ?? 60), 0, 100) / 100;
    let avg = null;
    if (e === 0) avg = C;
    else if (e === 1) avg = E;
    else if (E != null && C != null) avg = e * E + (1 - e) * C;
    else if (E != null) avg = E;
    else if (C != null) avg = C;
    return { avg, E, C, e, prov: avg != null && (E == null && e > 0 || C == null && e < 1) };
  }
  function semAvg(d, sem) {
    const mods = d.subjects.filter((m) => (m.semester || "") === sem);
    const pass = d.settings.scale / 2;
    let s = 0, w = 0, cr = 0, tot = 0, passed = 0, graded = 0;
    mods.forEach((m) => {
      const a = modAvg(d, m).avg;
      tot += Number(m.credits) || 0;
      if (a != null) {
        graded++;
        s += a * (Number(m.coef) || 1);
        w += Number(m.coef) || 1;
        if (a >= pass) {
          cr += Number(m.credits) || 0;
          passed++;
        }
      }
    });
    const avg = w ? s / w : null;
    const comp = avg != null && avg >= pass && graded === mods.length && mods.length > 0;
    return { avg, mods, credits: comp ? tot : cr, total: tot, comp, passed, graded };
  }
  function overall(d) {
    return semAvg(d, d.settings.semester).avg;
  }
  const fmtG = (v) => v == null ? "\u2014" : (Math.round(v * 100) / 100).toString();
  function parseQuick(text, subjects) {
    let s = " " + text + " ", due = null, priority = null, subj = null;
    const take = (re) => {
      const m2 = s.match(re);
      if (m2) s = s.replace(m2[0], " ");
      return m2;
    };
    let m;
    if (m = take(/\s!(high|h|urgent|med|medium|m|low|l)\b/i)) {
      const v = m[1].toLowerCase();
      priority = v[0] === "h" || v === "urgent" ? "high" : v[0] === "l" ? "low" : "med";
    }
    if (m = take(/\s#([\p{L}\d_-]+)/iu)) {
      const k = m[1].toLowerCase();
      const act = subjects.filter((x) => !x.archived);
      const f = act.find((x) => (x.code || "").toLowerCase() === k) || act.find((x) => x.name.toLowerCase().replace(/\s+/g, "").startsWith(k)) || act.find((x) => (x.code || "").toLowerCase().startsWith(k)) || act.find((x) => x.name.toLowerCase().includes(k));
      if (f) subj = f.id;
    }
    const t = today();
    if (m = take(/\s(today|tonight)\b/i)) due = t;
    else if (m = take(/\s(tomorrow|tmr|tmrw)\b/i)) due = addDays(t, 1);
    else if (m = take(/\sin\s(\d{1,3})\s(day|days|week|weeks)\b/i)) due = addDays(t, Number(m[1]) * (m[2].startsWith("w") ? 7 : 1));
    else if (m = take(/\snext\sweek\b/i)) due = addDays(t, 7);
    else if (m = take(/\s(?:on\s)?(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/i)) {
      const i = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(m[1].toLowerCase());
      let n = (i - wd(t) + 7) % 7;
      if (!n) n = 7;
      due = addDays(t, n);
    } else if (m = take(/\s(\d{1,2})\/(\d{1,2})\b/)) {
      const d = /* @__PURE__ */ new Date();
      let y = d.getFullYear();
      let c = iso(new Date(y, Number(m[2]) - 1, Number(m[1])));
      if (diff(c, t) < 0) c = iso(new Date(y + 1, Number(m[2]) - 1, Number(m[1])));
      due = c;
    }
    return { title: s.replace(/\s+/g, " ").trim(), due, priority, subj };
  }
  const P = {
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    calendar: "M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2",
    timetable: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
    tasks: "M9 6h11M9 12h11M9 18h11M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5",
    exams: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h4",
    notes: "M5 4h10l4 4v12H5zM9 9h4M9 13h6M9 17h6",
    cards: "M8 4h11v13H8zM5 7v13h11",
    focus: "M12 13m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 9v4l2.5 1.5M10 2h4M19 5l1.5-1.5",
    grades: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    modules: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    back: "M19 12H5M11 18l-6-6 6-6",
    plus: "M12 5v14M5 12h14",
    search: "M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M20 20l-4-4",
    gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
    play: "M7 4l13 8-13 8z",
    pause: "M7 4h3v16H7zM14 4h3v16h-3z",
    stop: "M6 6h12v12H6z",
    skip: "M5 4l10 8-10 8zM19 5v14",
    expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
    x: "M6 6l12 12M18 6L6 18",
    left: "M15 6l-6 6 6 6",
    right: "M9 6l6 6-6 6",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    pin: "M12 17v5M8 3h8l-1 6 3 3H6l3-3z",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    board: "M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z",
    list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
    bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
    sparkle: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
    flame: "M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z",
    check: "M5 12l5 5 9-10",
    book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5"
  };
  const isView = (h) => VIEWS.some((v) => v[0] === h) || /^module-[a-z0-9]+$/.test(h);
  const PAGE = document.body && document.body.dataset.page || "home";
  const pageFile = (v) => v === "home" ? "index.html" : v + ".html";
  const topOf = (v) => String(v).startsWith("module-") ? "modules" : v;
  const Icon = ({ n, ...p }) => /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", ...p }, /* @__PURE__ */ React.createElement("path", { d: P[n] }));
  const VIEWS = [["home", "Home", "home"], ["modules", "Modules", "modules"], ["calendar", "Calendar", "calendar"], ["timetable", "Timetable", "timetable"], ["tasks", "Tasks", "tasks"], ["exams", "Exams", "exams"], ["notes", "Notes", "notes"], ["flashcards", "Flashcards", "cards"], ["focus", "Focus & study", "focus"], ["grades", "Grades", "grades"]];
  function Ring({ pct, size = 64, stroke = 8, color = "var(--pri)", track = "var(--soft2)", children }) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = clamp(pct || 0, 0, 100);
    return /* @__PURE__ */ React.createElement("div", { className: "ringWrap", style: { width: size, height: size } }, /* @__PURE__ */ React.createElement("svg", { className: "ring", width: size, height: size, style: { transform: "rotate(-90deg)" } }, /* @__PURE__ */ React.createElement("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: track, strokeWidth: stroke }), /* @__PURE__ */ React.createElement("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: color, strokeWidth: stroke, strokeLinecap: "round", strokeDasharray: c, strokeDashoffset: c * (1 - p / 100) })), /* @__PURE__ */ React.createElement("div", { className: "in" }, children));
  }
  function Modal({ title, children, onClose, wide }) {
    useEffect(() => {
      const k = (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      };
      addEventListener("keydown", k);
      return () => removeEventListener("keydown", k);
    }, [onClose]);
    return /* @__PURE__ */ React.createElement("div", { className: "scrim", onMouseDown: (e) => e.target === e.currentTarget && onClose() }, /* @__PURE__ */ React.createElement("div", { className: "modal", style: wide ? { width: "min(760px,100%)" } : null, role: "dialog", "aria-modal": "true", "aria-label": title }, /* @__PURE__ */ React.createElement("h2", null, title), children));
  }
  function SubjSel({ value, onChange, all, id }) {
    const c = React.useContext(ModCtx);
    const [adding, setAdding] = useState(false);
    const [nm, setNm] = useState("");
    const list = c.mods.filter((m) => !m.archived || m.id === value);
    const ok = () => {
      if (!nm.trim()) return;
      const nid = c.add(nm.trim());
      onChange(nid);
      setNm("");
      setAdding(false);
    };
    const forced = !all && !list.length;
    if (adding || forced) return /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { gap: 6 } }, /* @__PURE__ */ React.createElement(
      "input",
      {
        autoFocus: !forced,
        list: "cs-mods-q",
        value: nm,
        placeholder: forced ? "Create your first module" : "New module name",
        onChange: (e) => setNm(e.target.value),
        "aria-label": "New module name",
        onKeyDown: (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            ok();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setAdding(false);
          }
        }
      }
    ), /* @__PURE__ */ React.createElement("datalist", { id: "cs-mods-q" }, CS_TEMPLATES.map((x) => /* @__PURE__ */ React.createElement("option", { key: x[0], value: x[0] }))), /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn sm pri", onClick: ok }, "Add"), !forced && /* @__PURE__ */ React.createElement("button", { type: "button", className: "iconbtn", onClick: () => setAdding(false), "aria-label": "Cancel" }, /* @__PURE__ */ React.createElement(Icon, { n: "x" })));
    return /* @__PURE__ */ React.createElement("select", { id, value: value || "", onChange: (e) => e.target.value === "__new" ? setAdding(true) : onChange(e.target.value), "aria-label": "Module" }, all && /* @__PURE__ */ React.createElement("option", { value: "all" }, "All modules"), list.map((s) => /* @__PURE__ */ React.createElement("option", { key: s.id, value: s.id }, s.code ? s.code + " \u2014 " : "", s.name)), !all && /* @__PURE__ */ React.createElement("option", { value: "__new" }, "+ New module\u2026"));
  }
  const Tag = ({ s }) => /* @__PURE__ */ React.createElement("span", { className: "tag" }, /* @__PURE__ */ React.createElement("i", { className: "dot", style: { background: s.color } }), /* @__PURE__ */ React.createElement("span", { className: "ellip" }, s.name));
  function ListEditor({ items, onChange, placeholder }) {
    const [v, setV] = useState("");
    const add = () => {
      if (!v.trim()) return;
      onChange([...items, { id: uid(), t: v.trim(), done: false }]);
      setV("");
    };
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("ul", { className: "list" }, items.map((it) => /* @__PURE__ */ React.createElement("li", { key: it.id, className: "item", style: { padding: "6px 0" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "check", checked: it.done, onChange: () => onChange(items.map((x) => x.id === it.id ? { ...x, done: !x.done } : x)), "aria-label": "Done" }), /* @__PURE__ */ React.createElement("input", { value: it.t, onChange: (e) => onChange(items.map((x) => x.id === it.id ? { ...x, t: e.target.value } : x)), style: { minHeight: 38, padding: "6px 10px" }, "aria-label": "Item" }), /* @__PURE__ */ React.createElement("button", { type: "button", className: "iconbtn", onClick: () => onChange(items.filter((x) => x.id !== it.id)), "aria-label": "Remove" }, /* @__PURE__ */ React.createElement(Icon, { n: "x" }))))), /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement("input", { value: v, placeholder, onChange: (e) => setV(e.target.value), onKeyDown: (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        add();
      }
    } }), /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn", onClick: add }, "Add")));
  }
  function DeskScene({ data, sub }) {
    const [, tick] = useState(0);
    useEffect(() => {
      const i = setInterval(() => tick((x) => x + 1), 3e4);
      return () => clearInterval(i);
    }, []);
    const now = /* @__PURE__ */ new Date(), h = now.getHours() + now.getMinutes() / 60;
    const phase = h < 5.5 || h >= 20.5 ? "night" : h < 8 ? "dawn" : h < 17.5 ? "day" : "dusk";
    const sky = { night: ["#0b1033", "#2c2a72"], dawn: ["#7f8be6", "#ffc59a"], day: ["#4aa8ff", "#c4e8ff"], dusk: ["#3a2a7a", "#ff8a5c"] }[phase];
    const dark = phase === "night" || phase === "dusk";
    const t = clamp((h - 6) / 13, 0, 1), sunX = 90 + t * 220, sunY = 215 - Math.sin(Math.PI * t) * 150;
    const wsI = data.settings.weekStart, w0 = ws(today(), wsI);
    const books = data.subjects.filter((s) => !s.archived).map((s) => ({ s, m: sumMin(data.sessions.filter((x) => x.subj === s.id && diff(x.date, w0) >= 0 && diff(x.date, w0) < 7)) })).sort((a, b) => b.m - a.m).slice(0, 6);
    let y = 300;
    const stack = books.map((b, i) => {
      const th = clamp(12 + b.m / 12, 12, 30);
      y -= th;
      return { ...b, y, th, w: 150 - i * 9 + i % 2 * 14, x: 80 + (i % 2 ? 10 : 0) + i * 7 % 13 };
    });
    const streak = streakOf(data.sessions), leaves = clamp(2 + streak * 2, 2, 14);
    const nm = nowMin(), todayCls = liveClasses(data).filter((c) => c.day === wd(today())).sort((a, b) => mins(a.start) - mins(b.start));
    const next = todayCls.find((c) => mins(c.end) > nm);
    const notes = data.tasks.filter((x) => x.status !== "done").sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
    const cut = (s, n) => s.length > n ? s.slice(0, n - 1) + "\u2026" : s;
    const wrap = (s) => {
      const w = s.split(" ");
      let a = "", b = "";
      for (const x of w) {
        if ((a + " " + x).trim().length <= 12 && !b) a = (a + " " + x).trim();
        else b = (b + " " + x).trim();
      }
      return [cut(a, 13), cut(b, 13)];
    };
    const hA = (now.getHours() % 12 + now.getMinutes() / 60) * 30, mA = now.getMinutes() * 6;
    const stars = [[95, 60], [140, 95], [190, 55], [240, 85], [290, 60], [120, 140], [310, 120], [175, 120], [265, 145], [215, 40]];
    const noteCols = ["#ffe27a", "#ffc0d0", "#b9e6ff"];
    return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 800 400", role: "img", "aria-label": `Your desk: ${phase}, ${streak}-day study streak` }, /* @__PURE__ */ React.createElement("defs", null, /* @__PURE__ */ React.createElement("linearGradient", { id: "sky", x1: "0", y1: "0", x2: "0", y2: "1" }, /* @__PURE__ */ React.createElement("stop", { offset: "0", stopColor: sky[0] }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: sky[1] })), /* @__PURE__ */ React.createElement("radialGradient", { id: "glow", cx: ".5", cy: "0", r: "1" }, /* @__PURE__ */ React.createElement("stop", { offset: "0", stopColor: "#ffe9a8", stopOpacity: ".75" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#ffe9a8", stopOpacity: "0" })), /* @__PURE__ */ React.createElement("linearGradient", { id: "screen", x1: "0", y1: "0", x2: "1", y2: "1" }, /* @__PURE__ */ React.createElement("stop", { offset: "0", stopColor: "#3d34d9" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "#1b1670" })), /* @__PURE__ */ React.createElement("clipPath", { id: "win" }, /* @__PURE__ */ React.createElement("rect", { x: "70", y: "36", width: "270", height: "210", rx: "6" }))), /* @__PURE__ */ React.createElement("rect", { width: "800", height: "400", fill: "var(--wall)" }), dark && /* @__PURE__ */ React.createElement("rect", { width: "800", height: "300", fill: "#0a0820", opacity: phase === "night" ? 0.32 : 0.16 }), /* @__PURE__ */ React.createElement("rect", { x: "60", y: "26", width: "290", height: "230", rx: "10", fill: "var(--card)", opacity: ".9" }), /* @__PURE__ */ React.createElement("g", { clipPath: "url(#win)" }, /* @__PURE__ */ React.createElement("rect", { x: "70", y: "36", width: "270", height: "210", fill: "url(#sky)" }), phase === "night" ? /* @__PURE__ */ React.createElement(React.Fragment, null, stars.map(([x, y2], i) => /* @__PURE__ */ React.createElement("circle", { key: i, className: "tw", style: { animationDelay: i * 0.4 + "s" }, cx: x, cy: y2, r: i % 3 ? 1.6 : 2.4, fill: "#fff" })), /* @__PURE__ */ React.createElement("circle", { cx: "285", cy: "80", r: "20", fill: "#fff6d8" }), /* @__PURE__ */ React.createElement("circle", { cx: "294", cy: "73", r: "18", fill: sky[0] })) : /* @__PURE__ */ React.createElement("circle", { cx: sunX, cy: sunY, r: "22", fill: phase === "day" ? "#ffd84d" : "#ffb36b" }), phase === "day" && /* @__PURE__ */ React.createElement("g", { className: "cloud", fill: "#fff", opacity: ".9" }, /* @__PURE__ */ React.createElement("ellipse", { cx: "130", cy: "80", rx: "30", ry: "12" }), /* @__PURE__ */ React.createElement("ellipse", { cx: "150", cy: "72", rx: "20", ry: "12" }), /* @__PURE__ */ React.createElement("ellipse", { cx: "250", cy: "120", rx: "26", ry: "9" })), /* @__PURE__ */ React.createElement("g", { fill: dark ? "#191640" : "#8d8fc4", opacity: dark ? 1 : 0.55 }, [[70, 190, 30, 60], [100, 170, 26, 80], [126, 200, 34, 50], [160, 160, 24, 90], [184, 185, 36, 65], [220, 150, 28, 100], [248, 190, 30, 60], [278, 175, 26, 75], [304, 195, 40, 55]].map(([x, y2, w2, h2], i) => /* @__PURE__ */ React.createElement("rect", { key: i, x, y: y2, width: w2, height: h2 }))), dark && [[106, 180], [112, 200], [166, 172], [172, 190], [226, 165], [232, 185], [226, 205], [284, 190], [190, 200], [310, 210]].map(([x, y2], i) => /* @__PURE__ */ React.createElement("rect", { key: i, x, y: y2, width: "5", height: "6", fill: "#ffd56b", opacity: i * 37 % 10 / 10 * 0.6 + 0.4 }))), /* @__PURE__ */ React.createElement("path", { d: "M205 36v210M70 141h270", stroke: "var(--card)", strokeWidth: "7" }), /* @__PURE__ */ React.createElement("rect", { x: "52", y: "250", width: "306", height: "12", rx: "4", fill: "var(--card)" }), /* @__PURE__ */ React.createElement("g", { transform: "translate(712 84)" }, /* @__PURE__ */ React.createElement("circle", { r: "44", fill: "var(--card)", stroke: "var(--ink)", strokeWidth: "4" }), [...Array(12)].map((_, i) => /* @__PURE__ */ React.createElement("line", { key: i, x1: "0", y1: "-36", x2: "0", y2: i % 3 ? -32 : -29, stroke: "var(--ink)", strokeWidth: i % 3 ? 2 : 3, transform: `rotate(${i * 30})` })), /* @__PURE__ */ React.createElement("line", { x1: "0", y1: "4", x2: "0", y2: "-20", stroke: "var(--ink)", strokeWidth: "5", strokeLinecap: "round", transform: `rotate(${hA})` }), /* @__PURE__ */ React.createElement("line", { x1: "0", y1: "6", x2: "0", y2: "-30", stroke: "var(--pri)", strokeWidth: "3", strokeLinecap: "round", transform: `rotate(${mA})` }), /* @__PURE__ */ React.createElement("circle", { r: "4", fill: "var(--coral)" })), notes.map((n, i) => {
      const [a, b] = wrap(n.title);
      const [rd] = relDue(n.due);
      return /* @__PURE__ */ React.createElement("g", { key: n.id, transform: `translate(${392 + i * 92} ${44 + i % 2 * 14}) rotate(${[-4, 3, -2][i]})` }, /* @__PURE__ */ React.createElement("rect", { width: "80", height: "80", fill: noteCols[i], rx: "2" }), /* @__PURE__ */ React.createElement("rect", { width: "80", height: "14", fill: "#000", opacity: ".05" }), /* @__PURE__ */ React.createElement("circle", { cx: "40", cy: "4", r: "4", fill: "var(--coral)" }), /* @__PURE__ */ React.createElement("text", { x: "8", y: "32", fontSize: "11", fontWeight: "700", fill: "#2a2a2a", fontFamily: "Plus Jakarta Sans,sans-serif" }, a), /* @__PURE__ */ React.createElement("text", { x: "8", y: "46", fontSize: "11", fontWeight: "700", fill: "#2a2a2a", fontFamily: "Plus Jakarta Sans,sans-serif" }, b), /* @__PURE__ */ React.createElement("text", { x: "8", y: "68", fontSize: "10", fontWeight: "800", fill: diff(n.due, today()) <= 0 ? "#c8341f" : "#555", fontFamily: "Plus Jakarta Sans,sans-serif" }, rd));
    }), dark && /* @__PURE__ */ React.createElement("path", { d: "M650 150 L560 300 L780 300 Z", fill: "url(#glow)" }), /* @__PURE__ */ React.createElement("rect", { x: "0", y: "300", width: "800", height: "100", fill: "var(--wood)" }), /* @__PURE__ */ React.createElement("rect", { x: "0", y: "296", width: "800", height: "12", fill: "var(--woodT)" }), /* @__PURE__ */ React.createElement("rect", { x: "0", y: "308", width: "800", height: "6", fill: "#000", opacity: ".08" }), stack.map((b, i) => /* @__PURE__ */ React.createElement("g", { key: b.s.id }, /* @__PURE__ */ React.createElement("title", null, `${b.s.name}: ${fmtH(b.m)} this week`), /* @__PURE__ */ React.createElement("rect", { x: b.x, y: b.y, width: b.w, height: b.th - 1, rx: "3", fill: b.s.color }), /* @__PURE__ */ React.createElement("rect", { x: b.x + b.w - 12, y: b.y + 3, width: "10", height: b.th - 7, fill: "#fff", opacity: ".85" }), /* @__PURE__ */ React.createElement("rect", { x: b.x + 10, y: b.y + b.th / 2 - 2, width: "40", height: "3", rx: "1.5", fill: "#fff", opacity: ".45" }))), /* @__PURE__ */ React.createElement("g", { transform: "translate(270 254)" }, [0, 1, 2].map((i) => /* @__PURE__ */ React.createElement("path", { key: i, className: "stm", style: { animationDelay: i * 0.9 + "s" }, d: `M${8 + i * 9} -4 q -5 -9 0 -16 q 5 -7 0 -14`, fill: "none", stroke: "var(--mute)", strokeWidth: "2.5", strokeLinecap: "round", opacity: ".6" })), /* @__PURE__ */ React.createElement("path", { d: "M32 10 h8 a10 10 0 0 1 0 20 h-8", fill: "none", stroke: "var(--coral)", strokeWidth: "5" }), /* @__PURE__ */ React.createElement("rect", { x: "0", y: "0", width: "36", height: "44", rx: "6", fill: "var(--coral)" }), /* @__PURE__ */ React.createElement("rect", { x: "0", y: "0", width: "36", height: "6", rx: "3", fill: "#000", opacity: ".15" })), /* @__PURE__ */ React.createElement("g", null, /* @__PURE__ */ React.createElement("rect", { x: "392", y: "166", width: "214", height: "130", rx: "10", fill: "#1d1b2b" }), /* @__PURE__ */ React.createElement("rect", { x: "401", y: "175", width: "196", height: "112", rx: "4", fill: "url(#screen)" }), /* @__PURE__ */ React.createElement("text", { x: "414", y: "200", fontSize: "11", fontWeight: "700", fill: "#ffb627", fontFamily: "Plus Jakarta Sans,sans-serif" }, next ? mins(next.start) <= nm ? "NOW" : "NEXT CLASS" : "TODAY"), /* @__PURE__ */ React.createElement("text", { x: "414", y: "224", fontSize: "16", fontWeight: "700", fill: "#fff", fontFamily: "Unbounded,sans-serif" }, cut(next ? sub(next.subj).name : "No more classes", 16)), /* @__PURE__ */ React.createElement("text", { x: "414", y: "244", fontSize: "12", fill: "#dcd9ff", fontFamily: "Plus Jakarta Sans,sans-serif" }, next ? `${next.start}\u2013${next.end}${next.room ? " \xB7 " + cut(next.room, 10) : ""}` : "Time to study or rest"), /* @__PURE__ */ React.createElement("rect", { x: "414", y: "260", width: "170", height: "6", rx: "3", fill: "#fff", opacity: ".18" }), /* @__PURE__ */ React.createElement("rect", { x: "414", y: "260", width: 170 * clamp(levelOf(xpOf(data)).pct, 0, 100) / 100, height: "6", rx: "3", fill: "#ffb627" }), /* @__PURE__ */ React.createElement("text", { x: "414", y: "280", fontSize: "10", fill: "#dcd9ff", fontFamily: "Plus Jakarta Sans,sans-serif" }, `Level ${levelOf(xpOf(data)).L} \xB7 ${titleOf(levelOf(xpOf(data)).L)}`), /* @__PURE__ */ React.createElement("path", { d: "M372 296 h254 l-14 10 h-226 z", fill: "#2c2a3d" })), /* @__PURE__ */ React.createElement("g", { stroke: "var(--ink)", strokeWidth: "7", strokeLinecap: "round", fill: "none" }, /* @__PURE__ */ React.createElement("path", { d: "M672 296 L 640 222 L 672 160" })), /* @__PURE__ */ React.createElement("ellipse", { cx: "672", cy: "298", rx: "30", ry: "7", fill: "var(--ink)" }), /* @__PURE__ */ React.createElement("path", { d: "M650 150 l44 -6 l10 26 l-62 10 z", fill: dark ? "#ffb627" : "var(--pri)", transform: "rotate(-14 672 160)" }), /* @__PURE__ */ React.createElement("g", { className: "plant" }, /* @__PURE__ */ React.createElement("path", { d: "M742 322 C 742 280 744 250 742 200", stroke: "#2f7d4f", strokeWidth: "4", fill: "none" }), [...Array(leaves)].map((_, i) => {
      const yy = 300 - i * 8, side = i % 2 ? 1 : -1;
      return /* @__PURE__ */ React.createElement("ellipse", { key: i, cx: 742 + side * 13, cy: yy, rx: "14", ry: "6", fill: i % 3 ? "#3fa66b" : "#2f8a57", transform: `rotate(${side * -28} ${742 + side * 13} ${yy})` });
    })), /* @__PURE__ */ React.createElement("path", { d: "M720 290 h44 l-6 34 h-32 z", fill: "#e07a4f" }), /* @__PURE__ */ React.createElement("rect", { x: "716", y: "284", width: "52", height: "10", rx: "3", fill: "#c96a42" }), /* @__PURE__ */ React.createElement("text", { x: "742", y: "352", fontSize: "12", fontWeight: "800", fill: "#fff", textAnchor: "middle", opacity: ".9", fontFamily: "Plus Jakarta Sans,sans-serif" }, streak ? `${streak}-day streak` : "water me: study today"));
  }
  function App() {
    const [data, setData] = useState(initial);
    const ref = useRef(data);
    ref.current = data;
    const [view, setView] = useState(() => {
      const h = location.hash.slice(1);
      if (PAGE === "modules" && /^module-[a-z0-9]+$/.test(h)) return h;
      return isView(PAGE) ? PAGE : "home";
    });
    const [modal, setModal] = useState(null);
    const [toast, setToast] = useState(null);
    const [pal, setPal] = useState(false);
    const [saved, setSaved] = useState(true);
    const [, tick] = useState(0);
    useEffect(() => {
      setSaved(write(data));
    }, [data]);
    useEffect(() => {
      const f = () => {
        const h = location.hash.slice(1);
        if (PAGE === "modules" && /^module-[a-z0-9]+$/.test(h)) setView(h);
        else if (!h) setView(PAGE);
      };
      addEventListener("hashchange", f);
      return () => removeEventListener("hashchange", f);
    }, []);
    useEffect(() => {
      if (!toast) return;
      const t = setTimeout(() => setToast(null), toast.undo ? 6500 : 3500);
      return () => clearTimeout(t);
    }, [toast]);
    const go = useCallback((v) => {
      const top = topOf(v);
      if (top !== PAGE) {
        location.href = pageFile(top) + (v !== top ? "#" + v : "");
        return;
      }
      setView(v);
      try {
        history.replaceState(null, "", v === top ? location.pathname + location.search : "#" + v);
      } catch (e) {
      }
      scrollTo({ top: 0 });
    }, []);
    const commit = useCallback((fn, msg) => {
      const prev = ref.current;
      const nd = fn(prev);
      ref.current = nd;
      setData(nd);
      if (msg) setToast({ msg, prev, undo: true });
    }, []);
    const put = (k, item) => commit((d) => ({ ...d, [k]: item.id && d[k].some((x) => x.id === item.id) ? d[k].map((x) => x.id === item.id ? item : x) : [...d[k], { ...item, id: item.id || uid() }] }));
    const del = (k, id, label) => commit((d) => ({ ...d, [k]: d[k].filter((x) => x.id !== id) }), `${label} deleted`);
    const sub = (id) => data.subjects.find((s) => s.id === id) || { id: "", name: "General", color: "#8a879a" };
    const say = (msg) => setToast({ msg });
    const askDelete = (ids, after) => {
      const set = new Set(ids), K = ["classes", "tasks", "exams", "notes", "cards", "sessions", "grades"], d0 = ref.current;
      const n = K.reduce((a, k) => a + d0[k].filter((x) => set.has(x.subj)).length, 0), names = d0.subjects.filter((m) => set.has(m.id)).map((m) => m.name);
      if (!names.length) return;
      setModal({ type: "confirm", defaults: {}, item: {
        title: ids.length === 1 ? `Delete \u201C${names[0]}\u201D?` : `Delete ${ids.length} modules?`,
        list: ids.length > 1 ? names : null,
        okLabel: ids.length === 1 ? "Delete module" : `Delete ${ids.length} modules`,
        msg: n ? `This also removes ${n} linked item${n === 1 ? "" : "s"} \u2014 classes, tasks, exams, notes, flashcards, study sessions and grades. You can undo straight after.` : "Nothing else is linked to it yet. You can undo straight after.",
        ok: () => {
          commit((d) => {
            const o = { ...d, subjects: d.subjects.filter((x) => !set.has(x.id)) };
            K.forEach((k) => {
              o[k] = d[k].filter((x) => !set.has(x.subj));
            });
            return o;
          }, `${ids.length === 1 ? names[0] : ids.length + " modules"} deleted`);
          after && after();
          if (ids.some((id) => location.hash === "#module-" + id)) go("modules");
        }
      } });
    };
    const open = (type, item = null, defaults = {}) => setModal({ type, item, defaults });
    const setStatus = (t, status, e) => {
      commit((d) => ({ ...d, tasks: d.tasks.map((x) => x.id === t.id ? { ...x, status, doneAt: status === "done" ? today() : null } : x) }));
      if (status === "done" && t.status !== "done") {
        confetti(e?.clientX, e?.clientY, 60);
        setToast({ msg: "Task done \xB7 +20 XP", prev: ref.current === data ? data : null, undo: false });
      }
    };
    const lvl = levelOf(xpOf(data)).L;
    const lvlRef = useRef(lvl);
    useEffect(() => {
      if (lvl > lvlRef.current) {
        confetti(innerWidth / 2, innerHeight / 3, 160);
        say(`Level up! You're now level ${lvl} \u2014 ${titleOf(lvl)}`);
        lvlRef.current = lvl;
      }
    }, [lvl]);
    const tm = data.timer, S = data.settings;
    const dur = tm.mode === "focus" ? S.pomo : tm.mode === "short" ? S.brk : tm.mode === "long" ? S.longBrk : null;
    const elapsed = (tm.acc || 0) + (tm.startedAt ? Date.now() - tm.startedAt : 0);
    const running = !!tm.startedAt;
    useEffect(() => {
      if (!running) return;
      const i = setInterval(() => tick((x) => x + 1), 1e3);
      return () => clearInterval(i);
    }, [running]);
    const timer = {
      tm,
      dur,
      elapsed,
      running,
      start: () => {
        primeAudio();
        commit((d) => ({ ...d, timer: { ...d.timer, subj: d.timer.subj || firstMod(d), startedAt: Date.now() } }));
      },
      pause: () => commit((d) => ({ ...d, timer: { ...d.timer, startedAt: null, acc: (d.timer.acc || 0) + Date.now() - d.timer.startedAt } })),
      mode: (m) => commit((d) => ({ ...d, timer: { ...d.timer, mode: m, startedAt: null, acc: 0 } })),
      set: (p) => commit((d) => ({ ...d, timer: { ...d.timer, ...p } })),
      reset: () => commit((d) => ({ ...d, timer: { ...d.timer, startedAt: null, acc: 0 } })),
      finish: (auto) => {
        const d = ref.current, t = d.timer;
        const el = (t.acc || 0) + (t.startedAt ? Date.now() - t.startedAt : 0);
        const m = t.mode === "focus" || t.mode === "free" ? Math.round(el / 6e4) : 0;
        const subj = t.subj || firstMod(d);
        let next = { ...t, startedAt: null, acc: 0 };
        if (t.mode === "focus" && auto) {
          const c = (t.cycle || 0) + 1;
          next = { ...next, cycle: c, mode: c % 4 === 0 ? "long" : "short" };
        } else if ((t.mode === "short" || t.mode === "long") && auto) {
          next = { ...next, mode: "focus" };
        }
        commit((x) => ({ ...x, timer: next, sessions: m >= 1 ? [...x.sessions, { id: uid(), subj, date: today(), minutes: m, task: t.task || "" }] : x.sessions }));
        if (auto) {
          if (d.settings.sound) chime();
          if (t.mode === "focus") {
            confetti(innerWidth / 2, innerHeight / 2, 100);
            say(`Focus complete \xB7 ${fmtH(m)} of ${sub(subj).name} logged. Take a break.`);
          } else say("Break over \u2014 ready for the next focus?");
        } else if (m >= 1) say(`Logged ${fmtH(m)} of ${sub(subj).name}`);
      }
    };
    useEffect(() => {
      if (running && dur && elapsed >= dur * 6e4) timer.finish(true);
    });
    useEffect(() => {
      if (running) {
        const rem = dur ? Math.max(0, dur * 6e4 - elapsed) : elapsed;
        const s = Math.floor(rem / 1e3);
        document.title = `${pad(Math.floor(s / 60))}:${pad(s % 60)} \xB7 ${tm.mode === "focus" || tm.mode === "free" ? "Focus" : "Break"}`;
      } else document.title = "Smart Student Hub";
    });
    useEffect(() => {
      const k = (e) => {
        const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "");
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          setPal((p) => !p);
          return;
        }
        if (typing || modal || pal) return;
        if (e.key === "/") {
          e.preventDefault();
          setPal(true);
        } else if (e.key === "n") {
          e.preventDefault();
          open("task");
        } else if (/^[0-9]$/.test(e.key) && !e.altKey && !e.metaKey && !e.ctrlKey && view !== "flashcards") {
          go(VIEWS[(Number(e.key) + 9) % 10][0]);
        }
      };
      addEventListener("keydown", k);
      return () => removeEventListener("keydown", k);
    }, [modal, pal, view]);
    const today_ = today();
    const badges = { tasks: data.tasks.filter((t) => t.status !== "done" && diff(t.due, today_) < 0).length, flashcards: data.cards.filter((c) => diff(c.due, today_) <= 0).length, exams: data.exams.filter((x) => {
      const n = diff(x.date, today_);
      return n >= 0 && n <= 7;
    }).length };
    const ctx = { data, commit, put, del, sub, open, go, say, setStatus, timer, setModal, setData, askDelete };
    const V = view.startsWith("module-") ? ModuleDetail : { home: Home, modules: Modules, calendar: Calendar, timetable: Timetable, tasks: Tasks, exams: Exams, notes: Notes, flashcards: Flashcards, focus: Focus, grades: Grades }[view];
    const modCtx = { mods: data.subjects, add: (name) => {
      const m = newModule(name, ref.current);
      commit((d) => ({ ...d, subjects: [...d.subjects, m] }));
      say(`Module \u201C${name}\u201D created in ${ref.current.settings.semester}`);
      return m.id;
    } };
    const lv = levelOf(xpOf(data));
    const initials = (S.name || "You").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    const navProps = { view, go, badges };
    return /* @__PURE__ */ React.createElement(ModCtx.Provider, { value: modCtx }, /* @__PURE__ */ React.createElement("div", { className: "app" }, /* @__PURE__ */ React.createElement("aside", { className: "rail" }, /* @__PURE__ */ React.createElement("div", { className: "brand" }, /* @__PURE__ */ React.createElement(Logo, null), /* @__PURE__ */ React.createElement("div", null, "Smart Student", /* @__PURE__ */ React.createElement("small", null, "Hub"))), /* @__PURE__ */ React.createElement("button", { className: "search", onClick: () => setPal(true) }, /* @__PURE__ */ React.createElement(Icon, { n: "search", width: "18", height: "18" }), /* @__PURE__ */ React.createElement("span", null, "Search or do anything"), /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "Ctrl K")), /* @__PURE__ */ React.createElement(NavLinks, { ...navProps, cursor: true }), /* @__PURE__ */ React.createElement("div", { className: "me", style: { marginTop: "auto" } }, /* @__PURE__ */ React.createElement("div", { className: "top" }, /* @__PURE__ */ React.createElement("div", { className: "avatar" }, initials), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("b", { className: "ellip" }, S.name || "Student"), /* @__PURE__ */ React.createElement("small", null, "Level ", lv.L, " \xB7 ", titleOf(lv.L))), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => open("settings"), "aria-label": "Settings" }, /* @__PURE__ */ React.createElement(Icon, { n: "gear" }))), /* @__PURE__ */ React.createElement("div", { className: "xpbar" }, /* @__PURE__ */ React.createElement("i", { style: { width: lv.pct + "%" } })), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("span", null, lv.into, " / ", lv.need, " XP"), running && /* @__PURE__ */ React.createElement("a", { href: pageFile("focus"), style: { color: "var(--sun)", fontWeight: 800 }, onClick: (e) => {
      e.preventDefault();
      go("focus");
    } }, "Timer running")))), /* @__PURE__ */ React.createElement("div", { className: "mobileTop" }, /* @__PURE__ */ React.createElement(NavLinks, { ...navProps }), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => setPal(true), "aria-label": "Search" }, /* @__PURE__ */ React.createElement(Icon, { n: "search" })), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => open("settings"), "aria-label": "Settings" }, /* @__PURE__ */ React.createElement(Icon, { n: "gear" }))), /* @__PURE__ */ React.createElement("main", { key: view, className: "fade" }, !saved && /* @__PURE__ */ React.createElement("p", { className: "empty", style: { marginBottom: 18 } }, "This browser is blocking storage, so changes last only until you close the page."), /* @__PURE__ */ React.createElement(V, { ...ctx, id: view.slice(7) }), data.sample && /* @__PURE__ */ React.createElement("div", { className: "sample" }, /* @__PURE__ */ React.createElement(Icon, { n: "sparkle", width: "18", height: "18" }), /* @__PURE__ */ React.createElement("span", { className: "grow" }, "You're exploring with sample data. Make it yours whenever you're ready."), /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => open("settings", null, { tab: "data" }) }, "Start fresh"), /* @__PURE__ */ React.createElement("button", { className: "btn sm ghost", onClick: () => commit((d) => ({ ...d, sample: false })) }, "Keep it"))), modal && /* @__PURE__ */ React.createElement(Modals, { modal, ctx, close: () => setModal(null) }), pal && /* @__PURE__ */ React.createElement(Palette, { ctx, close: () => setPal(false) }), toast && /* @__PURE__ */ React.createElement("div", { className: "toast" + (toast.undo ? "" : " solo"), role: "status" }, /* @__PURE__ */ React.createElement("span", null, toast.msg), toast.undo && /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => {
      ref.current = toast.prev;
      setData(toast.prev);
      setToast(null);
    } }, "Undo"))));
  }
  function NavLinks({ view, go, badges, cursor }) {
    const ref = useRef(null);
    const [c, setC] = useState(null);
    useLayoutEffect(() => {
      if (!cursor) return;
      const f = () => {
        const el = ref.current && ref.current.querySelector("a.on");
        setC(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
      };
      f();
      addEventListener("resize", f);
      const fo = document.fonts;
      fo && fo.ready && fo.ready.then(f);
      return () => removeEventListener("resize", f);
    }, [view, cursor]);
    return /* @__PURE__ */ React.createElement("nav", { ref, className: "nav", "aria-label": "Sections" }, cursor && c && /* @__PURE__ */ React.createElement("span", { className: "cursor", "aria-hidden": "true", style: { transform: `translateY(${c.y}px)`, height: c.h } }), VIEWS.map(([k, l, ic]) => {
      const on = view === k || k === "modules" && view.startsWith("module-");
      return /* @__PURE__ */ React.createElement("a", { key: k, href: pageFile(k), className: on ? "on" : "", "aria-current": on ? "page" : void 0, onClick: (e) => {
        e.preventDefault();
        go(k);
      } }, /* @__PURE__ */ React.createElement(Icon, { n: ic }), /* @__PURE__ */ React.createElement("span", { className: "lb" }, l), badges[k] > 0 && /* @__PURE__ */ React.createElement("span", { className: "badge", "aria-label": `${badges[k]} need attention` }, badges[k]));
    }));
  }
  const Logo = () => /* @__PURE__ */ React.createElement("svg", { width: "36", height: "36", viewBox: "0 0 36 36", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("rect", { width: "36", height: "36", rx: "10", fill: "#ffb627" }), /* @__PURE__ */ React.createElement("path", { d: "M8 14l10-5 10 5-10 5z", fill: "#2a2399" }), /* @__PURE__ */ React.createElement("path", { d: "M12 16.5v6c0 2 3 3.5 6 3.5s6-1.5 6-3.5v-6", stroke: "#2a2399", strokeWidth: "2.4", fill: "none" }), /* @__PURE__ */ React.createElement("path", { d: "M28 14v7", stroke: "#2a2399", strokeWidth: "2.2", strokeLinecap: "round" }));
  function Modals({ modal, ctx, close }) {
    const { type, item, defaults } = modal;
    const { data } = ctx;
    if (type === "settings") return /* @__PURE__ */ React.createElement(Settings, { ctx, close, tab: defaults.tab });
    if (type === "confirm") return /* @__PURE__ */ React.createElement(Modal, { title: item.title, onClose: close }, /* @__PURE__ */ React.createElement("p", { style: { marginTop: 0 } }, item.msg), item.list && /* @__PURE__ */ React.createElement("ul", { className: "small", style: { margin: "0 0 8px", paddingLeft: 20, maxHeight: 180, overflow: "auto" } }, item.list.map((n, i) => /* @__PURE__ */ React.createElement("li", { key: i }, n))), /* @__PURE__ */ React.createElement("div", { className: "mfoot" }, /* @__PURE__ */ React.createElement("button", { className: "btn ghost", onClick: close, autoFocus: true }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn danger solid", onClick: () => {
      item.ok();
      close();
    } }, /* @__PURE__ */ React.createElement(Icon, { n: "trash" }), item.okLabel)));
    const F = {
      task: {
        title: item ? "Edit task" : "New task",
        k: "tasks",
        label: "Task",
        init: { title: "", subj: firstMod(data), due: addDays(today(), 1), priority: "med", status: "todo", subtasks: [], notes: "" },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Task", /* @__PURE__ */ React.createElement("input", { autoFocus: true, value: f.title, onChange: (e) => set({ title: e.target.value }), placeholder: "e.g. Finish lab report" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Module", /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: f.subj, onChange: (v) => set({ subj: v }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Due date", /* @__PURE__ */ React.createElement("input", { type: "date", value: f.due, onChange: (e) => set({ due: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Priority", /* @__PURE__ */ React.createElement("select", { value: f.priority, onChange: (e) => set({ priority: e.target.value }) }, Object.entries(PRI).map(([v, l]) => /* @__PURE__ */ React.createElement("option", { key: v, value: v }, l)))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Status", /* @__PURE__ */ React.createElement("select", { value: f.status, onChange: (e) => set({ status: e.target.value, doneAt: e.target.value === "done" ? today() : null }) }, STATUS.map(([v, l]) => /* @__PURE__ */ React.createElement("option", { key: v, value: v }, l)))), /* @__PURE__ */ React.createElement("div", { className: "full" }, /* @__PURE__ */ React.createElement("label", { className: "f", style: { marginBottom: 6 } }, "Steps"), /* @__PURE__ */ React.createElement(ListEditor, { items: f.subtasks, onChange: (v) => set({ subtasks: v }), placeholder: "Add a step and press Enter" })), /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Notes", /* @__PURE__ */ React.createElement("textarea", { rows: "2", value: f.notes, onChange: (e) => set({ notes: e.target.value }) }))),
        ok: (f) => f.title.trim() ? "" : "Give the task a name."
      },
      module: {
        title: item ? "Edit module" : "New module",
        k: "subjects",
        label: "Module",
        init: { name: "", code: "", color: COLORS[data.subjects.length % COLORS.length], semester: data.settings.semester, coef: 1, credits: 0, teacher: "", email: "", examW: 60, links: [], archived: false },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Module name", /* @__PURE__ */ React.createElement(
          "input",
          {
            autoFocus: true,
            list: "cs-mods",
            value: f.name,
            placeholder: "e.g. Databases, Compilation, Web Development\u2026",
            onChange: (e) => {
              const v = e.target.value;
              const tp = !item && CS_TEMPLATES.find((x) => x[0].toLowerCase() === v.trim().toLowerCase());
              set(tp ? { name: v, code: tp[1], coef: tp[2], credits: tp[3] } : { name: v });
            }
          }
        ), /* @__PURE__ */ React.createElement("datalist", { id: "cs-mods" }, CS_TEMPLATES.map((x) => /* @__PURE__ */ React.createElement("option", { key: x[0], value: x[0] })))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Short code", /* @__PURE__ */ React.createElement("input", { value: f.code, onChange: (e) => set({ code: e.target.value.toUpperCase().slice(0, 8) }), placeholder: codeOf(f.name) || "e.g. BD" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Semester", /* @__PURE__ */ React.createElement("input", { list: "sems", value: f.semester, onChange: (e) => set({ semester: e.target.value }) }), /* @__PURE__ */ React.createElement("datalist", { id: "sems" }, SEMS.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s })))), /* @__PURE__ */ React.createElement("div", { className: "full" }, /* @__PURE__ */ React.createElement("span", { className: "f", style: { display: "block", marginBottom: 8, fontSize: 14, fontWeight: 700, color: "var(--mute)" } }, "Colour"), /* @__PURE__ */ React.createElement("div", { className: "swatches" }, COLORS.map((c) => /* @__PURE__ */ React.createElement("button", { type: "button", key: c, className: "sw" + (f.color === c ? " on" : ""), style: { background: c }, onClick: () => set({ color: c }), "aria-label": "Use colour " + c })), /* @__PURE__ */ React.createElement("input", { type: "color", value: f.color, onChange: (e) => set({ color: e.target.value }), "aria-label": "Custom colour" }))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Coefficient", /* @__PURE__ */ React.createElement("input", { type: "number", min: "0.5", step: "0.5", value: f.coef, onChange: (e) => set({ coef: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Credits (ECTS)", /* @__PURE__ */ React.createElement("input", { type: "number", min: "0", step: "1", value: f.credits, onChange: (e) => set({ credits: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Teacher", /* @__PURE__ */ React.createElement("input", { value: f.teacher, onChange: (e) => set({ teacher: e.target.value }), placeholder: "Optional" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Teacher email", /* @__PURE__ */ React.createElement("input", { type: "email", value: f.email, onChange: (e) => set({ email: e.target.value }), placeholder: "Optional" })), /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Grading split: final exam ", f.examW, "% \xB7 continuous assessment (TD, TP, tests) ", 100 - f.examW, "%", /* @__PURE__ */ React.createElement("input", { type: "range", min: "0", max: "100", step: "5", value: f.examW, onChange: (e) => set({ examW: Number(e.target.value) }) }), /* @__PURE__ */ React.createElement("div", { className: "chips" }, [[60, "60 / 40"], [50, "50 / 50"], [67, "67 / 33"], [100, "Exam only"], [0, "CC only"]].map(([v, l]) => /* @__PURE__ */ React.createElement("button", { type: "button", key: v, className: "chip" + (f.examW === v ? " on" : ""), onClick: () => set({ examW: v }) }, l)))), item && /* @__PURE__ */ React.createElement("label", { className: "row nowrap full", style: { gap: 10, fontWeight: 700 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "check", checked: !!f.archived, onChange: (e) => set({ archived: e.target.checked }) }), "Archived \u2014 a finished module: hidden from lists and the timetable, grades kept")),
        ok: (f) => f.name.trim() ? "" : "Give the module a name.",
        fix: (f) => ({ ...f, name: f.name.trim(), code: (f.code || codeOf(f.name)).trim(), coef: Number(f.coef) || 1, credits: Number(f.credits) || 0, semester: String(f.semester || "").trim() || data.settings.semester }),
        remove: (it) => {
          const K = ["classes", "tasks", "exams", "notes", "cards", "sessions", "grades"];
          const n = K.reduce((a, k) => a + data[k].filter((x) => x.subj === it.id).length, 0);
          ctx.commit((d) => {
            const o = { ...d, subjects: d.subjects.filter((x) => x.id !== it.id) };
            K.forEach((k) => {
              o[k] = d[k].filter((x) => x.subj !== it.id);
            });
            return o;
          }, `${it.name}${n ? ` and its ${n} items` : ""} deleted`);
          if (location.hash.includes(it.id)) ctx.go("modules");
        }
      },
      exam: {
        title: item ? "Edit exam" : "Add exam",
        k: "exams",
        label: "Exam",
        init: { title: "", subj: firstMod(data), date: addDays(today(), 7), time: "09:00", place: "", topics: [] },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Exam", /* @__PURE__ */ React.createElement("input", { autoFocus: true, value: f.title, onChange: (e) => set({ title: e.target.value }), placeholder: "e.g. Midterm \u2014 Calculus" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Module", /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: f.subj, onChange: (v) => set({ subj: v }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Room or place", /* @__PURE__ */ React.createElement("input", { value: f.place, onChange: (e) => set({ place: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Date", /* @__PURE__ */ React.createElement("input", { type: "date", value: f.date, onChange: (e) => set({ date: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Time", /* @__PURE__ */ React.createElement("input", { type: "time", value: f.time, onChange: (e) => set({ time: e.target.value }) })), /* @__PURE__ */ React.createElement("div", { className: "full" }, /* @__PURE__ */ React.createElement("label", { className: "f", style: { marginBottom: 6 } }, "Topics to revise"), /* @__PURE__ */ React.createElement(ListEditor, { items: f.topics, onChange: (v) => set({ topics: v }), placeholder: "Add a topic and press Enter" }))),
        ok: (f) => !f.title.trim() ? "Give the exam a name." : !f.date ? "Pick a date." : ""
      },
      class: {
        title: item ? "Edit class" : "Add class",
        k: "classes",
        label: "Class",
        init: { subj: firstMod(data), day: wd(today()), start: "08:00", end: "09:30", room: "", kind: "Lecture" },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f" }, "Module", /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: f.subj, onChange: (v) => set({ subj: v }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Type", /* @__PURE__ */ React.createElement("select", { value: f.kind, onChange: (e) => set({ kind: e.target.value }) }, KINDS.map((k) => /* @__PURE__ */ React.createElement("option", { key: k, value: k }, KIND_L[k])))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Day", /* @__PURE__ */ React.createElement("select", { value: f.day, onChange: (e) => set({ day: Number(e.target.value) }) }, order(data.settings.weekStart).map((i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i }, DAYS_L[i])))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Room", /* @__PURE__ */ React.createElement("input", { value: f.room, onChange: (e) => set({ room: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Starts", /* @__PURE__ */ React.createElement("input", { type: "time", value: f.start, onChange: (e) => set({ start: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Ends", /* @__PURE__ */ React.createElement("input", { type: "time", value: f.end, onChange: (e) => set({ end: e.target.value }) }))),
        ok: (f) => mins(f.end) <= mins(f.start) ? "The class has to end after it starts." : ""
      },
      session: {
        title: item ? "Edit study session" : "Log study time",
        k: "sessions",
        label: "Session",
        init: { subj: firstMod(data), date: today(), minutes: 45 },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f" }, "Module", /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: f.subj, onChange: (v) => set({ subj: v }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Date", /* @__PURE__ */ React.createElement("input", { type: "date", value: f.date, onChange: (e) => set({ date: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Minutes", /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", max: "1440", value: f.minutes, onChange: (e) => set({ minutes: e.target.value }) }), /* @__PURE__ */ React.createElement("div", { className: "chips", style: { marginTop: 4 } }, [15, 25, 30, 45, 60, 90, 120].map((m) => /* @__PURE__ */ React.createElement("button", { type: "button", key: m, className: "chip" + (Number(f.minutes) === m ? " on" : ""), onClick: () => set({ minutes: m }) }, fmtH(m)))))),
        ok: (f) => Number(f.minutes) > 0 ? "" : "Enter how many minutes you studied.",
        fix: (f) => ({ ...f, minutes: Math.round(Number(f.minutes)) })
      },
      grade: {
        title: item ? "Edit grade" : "Add grade",
        k: "grades",
        label: "Grade",
        init: { subj: firstMod(data), name: "", score: "", max: data.settings.scale, weight: 1, kind: "cc" },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Assessment", /* @__PURE__ */ React.createElement("input", { autoFocus: true, value: f.name, onChange: (e) => set({ name: e.target.value }), placeholder: "e.g. TD test, TP mark, Final exam" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Module", /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: f.subj, onChange: (v) => set({ subj: v }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Counts as", /* @__PURE__ */ React.createElement("select", { value: f.kind || "cc", onChange: (e) => set({ kind: e.target.value }) }, /* @__PURE__ */ React.createElement("option", { value: "cc" }, "Continuous assessment (TD, TP, tests)"), /* @__PURE__ */ React.createElement("option", { value: "exam" }, "Final exam"))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Weight within that part", /* @__PURE__ */ React.createElement("input", { type: "number", min: "0", step: "0.5", value: f.weight, onChange: (e) => set({ weight: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Score", /* @__PURE__ */ React.createElement("input", { type: "number", step: "0.25", value: f.score, onChange: (e) => set({ score: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Out of", /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", step: "1", value: f.max, onChange: (e) => set({ max: e.target.value }) }))),
        ok: (f) => !f.name.trim() ? "Name the assessment." : f.score === "" || isNaN(f.score) ? "Enter the score." : !(Number(f.max) > 0) ? '"Out of" must be above 0.' : Number(f.score) > Number(f.max) ? "The score is higher than the maximum." : "",
        fix: (f) => ({ ...f, score: Number(f.score), max: Number(f.max), weight: Number(f.weight) || 1 })
      },
      card: {
        title: item ? "Edit flashcard" : "New flashcard",
        k: "cards",
        label: "Card",
        init: { subj: firstMod(data), q: "", a: "", box: 1, due: today() },
        body: (f, set) => /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Module", /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: f.subj, onChange: (v) => set({ subj: v }) })), /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Question (front)", /* @__PURE__ */ React.createElement("textarea", { autoFocus: true, rows: "2", value: f.q, onChange: (e) => set({ q: e.target.value }) })), /* @__PURE__ */ React.createElement("label", { className: "f full" }, "Answer (back)", /* @__PURE__ */ React.createElement("textarea", { rows: "3", value: f.a, onChange: (e) => set({ a: e.target.value }) }))),
        ok: (f) => f.q.trim() && f.a.trim() ? "" : "Fill in both sides of the card.",
        more: true
      }
    }[type];
    return /* @__PURE__ */ React.createElement(EditForm, { key: type + (item?.id || ""), cfg: F, item, defaults, ctx, close });
  }
  function EditForm({ cfg, item, defaults, ctx, close }) {
    const [f, setF] = useState(() => ({ ...cfg.init, ...defaults, ...item || {} }));
    const [err, setErr] = useState("");
    const set = (p) => setF((x) => ({ ...x, ...p }));
    const save = (again) => {
      const m = cfg.ok(f);
      if (m) {
        setErr(m);
        return;
      }
      const v = cfg.fix ? cfg.fix(f) : f;
      ctx.put(cfg.k, v);
      if (again) {
        setF({ ...cfg.init, subj: f.subj });
        setErr("");
        ctx.say("Saved \u2014 add the next one");
      } else close();
    };
    return /* @__PURE__ */ React.createElement(Modal, { title: cfg.title, onClose: close }, /* @__PURE__ */ React.createElement("form", { onSubmit: (e) => {
      e.preventDefault();
      save(false);
    } }, /* @__PURE__ */ React.createElement("div", { className: "fields" }, cfg.body(f, set)), err && /* @__PURE__ */ React.createElement("p", { className: "err", role: "alert" }, err), /* @__PURE__ */ React.createElement("div", { className: "mfoot" }, item && /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn danger left", onClick: () => {
      cfg.remove ? cfg.remove(item) : ctx.del(cfg.k, item.id, cfg.label);
      close();
    } }, /* @__PURE__ */ React.createElement(Icon, { n: "trash" }), "Delete"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn ghost", onClick: close }, "Cancel"), cfg.more && !item && /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn", onClick: () => save(true) }, "Save & add another"), /* @__PURE__ */ React.createElement("button", { className: "btn pri" }, "Save"))));
  }
  function Palette({ ctx, close }) {
    const { data, go, open, sub } = ctx;
    const [q, setQ] = useState("");
    const [i, setI] = useState(0);
    const listRef = useRef(null);
    const items = useMemo(() => {
      const ql = q.trim().toLowerCase();
      const acts = [
        ["New task", "tasks", () => open("task"), "N"],
        ["Add module", "modules", () => open("module")],
        ["Add exam", "exams", () => open("exam")],
        ["Add class", "timetable", () => open("class")],
        ["New flashcard", "cards", () => open("card")],
        ["Log study time", "focus", () => open("session")],
        ["Add grade", "grades", () => open("grade")],
        ["Start a focus session", "play", () => {
          go("focus");
          ctx.timer.start();
        }],
        ["Review due flashcards", "cards", () => {
          try {
            sessionStorage.setItem("ssh-study", "due");
          } catch (e) {
          }
          go("flashcards");
        }],
        ["Settings & backup", "gear", () => open("settings")]
      ].map(([l, ic, run2, k]) => ({ l, ic, run: run2, hint: k ? `Press ${k}` : "Action" }));
      const nav = VIEWS.map(([k, l, ic], n) => ({ l: "Go to " + l, ic, run: () => go(k), hint: String(n + 1) }));
      let out = [...acts, ...nav].filter((x) => !ql || x.l.toLowerCase().includes(ql));
      if (ql.length >= 2) {
        const has = (s) => String(s || "").toLowerCase().includes(ql);
        data.subjects.filter((m) => has(m.name) || has(m.code)).slice(0, 4).forEach((m) => out.push({ l: m.name, ic: "modules", hint: "Module" + (m.code ? " \xB7 " + m.code : ""), run: () => go("module-" + m.id) }));
        data.tasks.filter((t) => has(t.title)).slice(0, 5).forEach((t) => out.push({ l: t.title, ic: "tasks", hint: "Task \xB7 " + relDue(t.due)[0], run: () => open("task", t) }));
        data.exams.filter((x) => has(x.title)).slice(0, 3).forEach((x) => out.push({ l: x.title, ic: "exams", hint: "Exam \xB7 " + fmtD(x.date), run: () => open("exam", x) }));
        data.notes.filter((n) => has(n.title) || has(n.body)).slice(0, 5).forEach((n) => out.push({ l: n.title || "Untitled note", ic: "notes", hint: "Note \xB7 " + sub(n.subj).name, run: () => {
          try {
            sessionStorage.setItem("ssh-note", n.id);
          } catch (e) {
          }
          go("notes");
        } }));
        data.cards.filter((c) => has(c.q) || has(c.a)).slice(0, 4).forEach((c) => out.push({ l: c.q, ic: "cards", hint: "Flashcard", run: () => open("card", c) }));
        const p = parseQuick(q, data.subjects);
        if (p.title) out.unshift({
          l: `Create task \u201C${p.title}\u201D`,
          ic: "plus",
          hint: [p.subj && sub(p.subj).name, p.due && relDue(p.due)[0], p.priority && PRI[p.priority]].filter(Boolean).join(" \xB7 ") || "Task",
          run: () => {
            ctx.put("tasks", { title: p.title, subj: p.subj || firstMod(data), due: p.due || addDays(today(), 1), priority: p.priority || "med", status: "todo", subtasks: [], notes: "" });
            ctx.say("Task added");
          }
        });
      }
      return out.slice(0, 14);
    }, [q, data]);
    useEffect(() => setI(0), [q]);
    useEffect(() => {
      listRef.current?.children[i]?.scrollIntoView({ block: "nearest" });
    }, [i]);
    const run = (x) => {
      close();
      setTimeout(x.run, 0);
    };
    return /* @__PURE__ */ React.createElement("div", { className: "scrim pal", onMouseDown: (e) => e.target === e.currentTarget && close() }, /* @__PURE__ */ React.createElement("div", { className: "box", role: "dialog", "aria-label": "Command palette" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        autoFocus: true,
        value: q,
        onChange: (e) => setQ(e.target.value),
        placeholder: "Search, jump, or type a task like \u201COS lab report friday #os !high\u201D",
        "aria-label": "Command",
        onKeyDown: (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setI((x) => Math.min(items.length - 1, x + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setI((x) => Math.max(0, x - 1));
          } else if (e.key === "Enter" && items[i]) {
            e.preventDefault();
            run(items[i]);
          } else if (e.key === "Escape") {
            close();
          }
        }
      }
    ), /* @__PURE__ */ React.createElement("ul", { ref: listRef, role: "listbox" }, items.map((x, n) => /* @__PURE__ */ React.createElement("li", { key: n, role: "option", "aria-selected": n === i, className: n === i ? "on" : "", onMouseEnter: () => setI(n), onClick: () => run(x) }, /* @__PURE__ */ React.createElement(Icon, { n: x.ic }), /* @__PURE__ */ React.createElement("span", { className: "ellip" }, x.l), /* @__PURE__ */ React.createElement("small", null, x.hint))), !items.length && /* @__PURE__ */ React.createElement("li", { className: "muted" }, "Nothing found")), /* @__PURE__ */ React.createElement("div", { className: "ft" }, /* @__PURE__ */ React.createElement("span", null, "\u2191\u2193 to move"), /* @__PURE__ */ React.createElement("span", null, "Enter to run"), /* @__PURE__ */ React.createElement("span", null, "Esc to close"))));
  }
  function Home(ctx) {
    const { data, sub, go, open, setStatus } = ctx;
    const t = today(), S = data.settings, w0 = ws(t, S.weekStart);
    const hr = (/* @__PURE__ */ new Date()).getHours();
    const greet = hr < 5 ? "Burning the midnight oil" : hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
    const nm = nowMin();
    const cls = liveClasses(data).filter((c) => c.day === wd(t)).sort((a, b) => mins(a.start) - mins(b.start));
    const open_ = data.tasks.filter((x) => x.status !== "done").sort((a, b) => a.due.localeCompare(b.due) || { high: 0, med: 1, low: 2 }[a.priority] - { high: 0, med: 1, low: 2 }[b.priority]);
    const dueToday = open_.filter((x) => diff(x.due, t) <= 0);
    const examsT = data.exams.filter((x) => x.date === t);
    const up = data.exams.filter((x) => diff(x.date, t) >= 0).sort((a, b) => a.date.localeCompare(b.date));
    const wm = sumMin(data.sessions.filter((s) => diff(s.date, w0) >= 0 && diff(s.date, w0) < 7));
    const goalP = wm / 60 / (Number(S.goal) || 1) * 100;
    const doneW = data.tasks.filter((x) => x.status === "done" && x.doneAt && diff(x.doneAt, w0) >= 0).length;
    const avg = overall(data);
    const dueCards = data.cards.filter((c) => diff(c.due, t) <= 0).length;
    const streak = streakOf(data.sessions);
    const agenda = [...cls.map((c) => ({ k: "c", m: mins(c.start), c })), ...examsT.map((x) => ({ k: "e", m: mins(x.time), x }))].sort((a, b) => a.m - b.m);
    const nowIdx = agenda.findIndex((a) => a.m > nm);
    const summary = [cls.length ? `${cls.length} ${cls.length === 1 ? "class" : "classes"}` : "no classes", dueToday.length ? `${dueToday.length} ${dueToday.length === 1 ? "task" : "tasks"} due` : null, examsT.length ? `${examsT.length} exam today` : null].filter(Boolean).join(", ");
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "hello" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, greet, S.name ? `, ${S.name}` : ""), /* @__PURE__ */ React.createElement("p", null, fmtD(t, { weekday: "long", day: "numeric", month: "long" }), " \u2014 today you have ", summary, ".")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => go("focus") }, /* @__PURE__ */ React.createElement(Icon, { n: "play" }), "Focus"), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => open("task") }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "New task"))), /* @__PURE__ */ React.createElement("div", { className: "heroGrid" }, /* @__PURE__ */ React.createElement("div", { className: "card scene" }, /* @__PURE__ */ React.createElement(DeskScene, { data, sub }), /* @__PURE__ */ React.createElement("div", { className: "cap" }, /* @__PURE__ */ React.createElement("span", null, "Books grow with this week's study"), /* @__PURE__ */ React.createElement("span", null, "The plant grows with your streak"))), /* @__PURE__ */ React.createElement("section", { className: "card agenda" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Today"), /* @__PURE__ */ React.createElement("a", { href: pageFile("timetable"), onClick: (e) => {
      e.preventDefault();
      go("timetable");
    } }, "Timetable")), agenda.length || dueToday.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, agenda.map((a, n) => /* @__PURE__ */ React.createElement(React.Fragment, { key: n }, n === nowIdx && /* @__PURE__ */ React.createElement("li", { className: "nowline" }, "Now \xB7 ", hhmm(nm)), a.k === "c" ? (() => {
      const s = sub(a.c.subj), live = nm >= mins(a.c.start) && nm < mins(a.c.end), past = nm >= mins(a.c.end);
      return /* @__PURE__ */ React.createElement("li", { className: "item", style: { opacity: past ? 0.55 : 1 } }, /* @__PURE__ */ React.createElement("div", { className: "t" }, a.c.start, /* @__PURE__ */ React.createElement("small", null, a.c.end)), /* @__PURE__ */ React.createElement("span", { className: "vbar", style: { background: s.color } }), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b" }, s.name), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, a.c.kind, a.c.room ? ` \xB7 ${a.c.room}` : "")), live && /* @__PURE__ */ React.createElement("span", { className: "tag", style: { background: "var(--sun)", color: "var(--sunInk)" } }, "Now"));
    })() : /* @__PURE__ */ React.createElement("li", { className: "item" }, /* @__PURE__ */ React.createElement("div", { className: "t" }, a.x.time), /* @__PURE__ */ React.createElement("span", { className: "vbar", style: { background: "var(--coral)" } }), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b" }, a.x.title), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, "Exam", a.x.place ? ` \xB7 ${a.x.place}` : "")), /* @__PURE__ */ React.createElement("span", { className: "tag", style: { background: "var(--coral)", color: "#fff" } }, "Exam")))), nowIdx === -1 && agenda.length > 0 && /* @__PURE__ */ React.createElement("li", { className: "nowline" }, "Now \xB7 ", hhmm(nm), " \u2014 classes are over"), dueToday.map((x) => /* @__PURE__ */ React.createElement(TaskRow, { key: x.id, t: x, ctx }))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "A free day. Plan a focus session or get ahead on a task."))), /* @__PURE__ */ React.createElement("div", { className: "grid g4", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "card stat" }, /* @__PURE__ */ React.createElement(Ring, { pct: goalP, color: "var(--pri)" }, /* @__PURE__ */ React.createElement("span", null, Math.round(goalP), "%")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Studied this week"), /* @__PURE__ */ React.createElement("div", { className: "v" }, fmtH(wm)), /* @__PURE__ */ React.createElement("div", { className: "s" }, "Goal ", S.goal, "h \xB7 ", streak, "-day streak"))), /* @__PURE__ */ React.createElement("div", { className: "card stat clickable", onClick: () => go("tasks") }, /* @__PURE__ */ React.createElement(Ring, { pct: data.tasks.length ? data.tasks.filter((x) => x.status === "done").length / data.tasks.length * 100 : 0, color: "var(--ok)" }, /* @__PURE__ */ React.createElement(Icon, { n: "check", width: "20", height: "20" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Open tasks"), /* @__PURE__ */ React.createElement("div", { className: "v" }, open_.length), /* @__PURE__ */ React.createElement("div", { className: "s", style: open_.some((x) => diff(x.due, t) < 0) ? { color: "var(--coral)", fontWeight: 800 } : null }, open_.filter((x) => diff(x.due, t) < 0).length ? `${open_.filter((x) => diff(x.due, t) < 0).length} overdue` : `${doneW} done this week`))), /* @__PURE__ */ React.createElement("div", { className: "card stat clickable", onClick: () => go("exams") }, /* @__PURE__ */ React.createElement("div", { className: "cd", style: { background: up[0] ? sub(up[0].subj).color : "var(--soft2)" } }, /* @__PURE__ */ React.createElement("b", null, up[0] ? diff(up[0].date, t) : "\u2014"), /* @__PURE__ */ React.createElement("span", null, up[0] ? "days" : "")), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Next exam"), /* @__PURE__ */ React.createElement("div", { className: "v", style: { fontSize: 17, whiteSpace: "normal" }, title: up[0]?.title }, up[0] ? sub(up[0].subj).name : "None planned"), /* @__PURE__ */ React.createElement("div", { className: "s" }, up[0] ? `${fmtD(up[0].date)} \xB7 ${readiness(up[0])}% ready` : "Add one to start a countdown"))), /* @__PURE__ */ React.createElement("div", { className: "card stat clickable", onClick: () => go("grades") }, /* @__PURE__ */ React.createElement(Ring, { pct: avg != null ? avg / S.scale * 100 : 0, color: avg != null && avg < S.scale / 2 ? "var(--coral)" : "var(--sun)" }, /* @__PURE__ */ React.createElement("span", null, avg != null ? Math.round(avg / S.scale * 100) + "%" : "\u2014")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Average"), /* @__PURE__ */ React.createElement("div", { className: "v" }, fmtG(avg), /* @__PURE__ */ React.createElement("span", { className: "muted", style: { fontSize: 15 } }, " /", S.scale)), /* @__PURE__ */ React.createElement("div", { className: "s" }, S.semester, " average")))), (() => {
      const cur = data.subjects.filter((m) => !m.archived && m.semester === S.semester);
      const L = cur.length ? cur : data.subjects.filter((m) => !m.archived);
      return /* @__PURE__ */ React.createElement("section", { className: "card", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "My modules \xB7 ", S.semester), /* @__PURE__ */ React.createElement("a", { href: pageFile("modules"), onClick: (e) => {
        e.preventDefault();
        go("modules");
      } }, "Manage modules")), /* @__PURE__ */ React.createElement("div", { className: "mstrip" }, L.map((m) => {
        const a = modAvg(data, m).avg, wm2 = sumMin(data.sessions.filter((x) => x.subj === m.id && diff(x.date, w0) >= 0 && diff(x.date, w0) < 7)), op = data.tasks.filter((x) => x.subj === m.id && x.status !== "done").length;
        return /* @__PURE__ */ React.createElement("button", { key: m.id, className: "mchip", style: { "--c": m.color }, onClick: () => go("module-" + m.id) }, /* @__PURE__ */ React.createElement("span", { className: "code" }, m.code || codeOf(m.name)), /* @__PURE__ */ React.createElement("span", { className: "nm ellip" }, m.name), /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, fmtG(a), " avg \xB7 ", fmtH(wm2), " \xB7 ", op, " task", op === 1 ? "" : "s"));
      }), /* @__PURE__ */ React.createElement("button", { className: "mchip add", onClick: () => open("module") }, /* @__PURE__ */ React.createElement(Icon, { n: "plus", width: "20", height: "20" }), "Add module")));
    })(), /* @__PURE__ */ React.createElement("div", { className: "grid g3" }, /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Coming up"), /* @__PURE__ */ React.createElement("a", { href: pageFile("tasks"), onClick: (e) => {
      e.preventDefault();
      go("tasks");
    } }, "All tasks")), open_.filter((x) => diff(x.due, t) > 0).length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, open_.filter((x) => diff(x.due, t) > 0).slice(0, 5).map((x) => /* @__PURE__ */ React.createElement(TaskRow, { key: x.id, t: x, ctx }))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "Nothing else coming up.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Exam countdown"), /* @__PURE__ */ React.createElement("a", { href: pageFile("exams"), onClick: (e) => {
      e.preventDefault();
      go("exams");
    } }, "All exams")), up.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, up.slice(0, 4).map((x) => {
      const s = sub(x.subj), n = diff(x.date, t), r = readiness(x);
      return /* @__PURE__ */ React.createElement("li", { key: x.id, className: "item clickable", onClick: () => go("exams") }, /* @__PURE__ */ React.createElement("div", { className: "cd", style: { background: s.color, width: 52, height: 52, borderRadius: 14 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18 } }, n), /* @__PURE__ */ React.createElement("span", null, n === 1 ? "day" : "days")), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b ellip" }, x.title), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, fmtD(x.date), " \xB7 ", x.time), /* @__PURE__ */ React.createElement("div", { className: "meter", style: { marginTop: 6, height: 5 } }, /* @__PURE__ */ React.createElement("i", { style: { width: r + "%", background: s.color } }))));
    })) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No upcoming exams.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Study rhythm"), /* @__PURE__ */ React.createElement("a", { href: pageFile("focus"), onClick: (e) => {
      e.preventDefault();
      go("focus");
    } }, "Details")), /* @__PURE__ */ React.createElement(Heatmap, { sessions: data.sessions, weeks: 17, start: S.weekStart }), /* @__PURE__ */ React.createElement("hr", { className: "sep" }), /* @__PURE__ */ React.createElement("div", { className: "row nowrap" }, /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b" }, dueCards, " flashcards due"), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, data.cards.length, " cards in ", new Set(data.cards.map((c) => c.subj)).size, " decks")), /* @__PURE__ */ React.createElement("button", { className: "btn sun sm", disabled: !dueCards, onClick: () => {
      try {
        sessionStorage.setItem("ssh-study", "due");
      } catch (e) {
      }
      go("flashcards");
    } }, "Review")))));
  }
  const readiness = (x) => x.topics.length ? Math.round(x.topics.filter((t) => t.done).length / x.topics.length * 100) : 0;
  function TaskRow({ t, ctx }) {
    const s = ctx.sub(t.subj);
    const [txt, cls] = relDue(t.due);
    const done = t.status === "done";
    const st = t.subtasks.length;
    return /* @__PURE__ */ React.createElement("li", { className: "item" + (done ? " done" : "") }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "check", checked: done, "aria-label": `Mark \u201C${t.title}\u201D done`, onChange: (e) => ctx.setStatus(t, done ? "todo" : "done", e.nativeEvent) }), /* @__PURE__ */ React.createElement("div", { className: "grow clickable", style: { padding: "2px 6px", margin: "-2px -6px" }, onClick: () => ctx.open("task", t) }, /* @__PURE__ */ React.createElement("div", { className: "ttl b", style: { lineHeight: 1.35 } }, t.title), /* @__PURE__ */ React.createElement("div", { className: "row", style: { gap: 8, marginTop: 3 } }, /* @__PURE__ */ React.createElement(Tag, { s }), t.priority === "high" && !done && /* @__PURE__ */ React.createElement("span", { className: "tiny b pr-high" }, "High priority"), st > 0 && /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, t.subtasks.filter((x) => x.done).length, "/", st, " steps"), t.status === "doing" && !done && /* @__PURE__ */ React.createElement("span", { className: "tiny b", style: { color: "var(--pri)" } }, "In progress"))), !done && /* @__PURE__ */ React.createElement("span", { className: "due " + cls }, txt));
  }
  function Heatmap({ sessions, weeks = 18, start = 0 }) {
    const t = today(), first = addDays(ws(t, start), -(weeks - 1) * 7);
    const by = {};
    sessions.forEach((s) => {
      by[s.date] = (by[s.date] || 0) + (Number(s.minutes) || 0);
    });
    const cells = [...Array(weeks * 7)].map((_, i) => {
      const d = addDays(first, i), m = by[d] || 0;
      return { d, m, l: diff(d, t) > 0 ? -1 : m === 0 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 120 ? 3 : 4 };
    });
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "heat", style: { gridTemplateColumns: `repeat(${weeks},minmax(0,1fr))` } }, cells.map((c) => /* @__PURE__ */ React.createElement("i", { key: c.d, className: (c.l > 0 ? "l" + c.l : "") + (c.d === t ? " today" : ""), style: c.l < 0 ? { opacity: 0.25 } : null, title: `${fmtD(c.d)}: ${c.m ? fmtH(c.m) : "no study"}` }))), /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "space-between", marginTop: 8 } }, /* @__PURE__ */ React.createElement("span", { className: "tiny muted" }, weeks, " weeks"), /* @__PURE__ */ React.createElement("span", { className: "legend" }, "Less", /* @__PURE__ */ React.createElement("i", { style: { background: "var(--soft2)" } }), /* @__PURE__ */ React.createElement("i", { className: "l1", style: { background: "color-mix(in srgb,var(--pri) 30%,var(--soft2))" } }), /* @__PURE__ */ React.createElement("i", { style: { background: "color-mix(in srgb,var(--pri) 55%,var(--soft2))" } }), /* @__PURE__ */ React.createElement("i", { style: { background: "color-mix(in srgb,var(--pri) 80%,var(--soft2))" } }), /* @__PURE__ */ React.createElement("i", { style: { background: "var(--pri)" } }), "More")));
  }
  function Calendar(ctx) {
    const { data, sub, open } = ctx;
    const t = today(), S = data.settings;
    const [m, setM] = useState(() => t.slice(0, 7));
    const [sel, setSel] = useState(t);
    const first = m + "-01", gs = ws(first, S.weekStart);
    const cells = [...Array(42)].map((_, i) => addDays(gs, i));
    const rows = cells[35].slice(0, 7) === m ? 6 : 5;
    const by = (d) => ({ tasks: data.tasks.filter((x) => x.due === d), exams: data.exams.filter((x) => x.date === d), min: sumMin(data.sessions.filter((s) => s.date === d)) });
    const shift = (n) => {
      const d = parse(first);
      d.setMonth(d.getMonth() + n);
      setM(iso(d).slice(0, 7));
    };
    const D = by(sel);
    const cls = liveClasses(data).filter((c) => c.day === wd(sel)).sort((a, b) => mins(a.start) - mins(b.start));
    const monthMin = sumMin(data.sessions.filter((s) => s.date.startsWith(m)));
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, parse(first).toLocaleDateString(void 0, { month: "long", year: "numeric" })), /* @__PURE__ */ React.createElement("p", null, ((n) => `${n} exam${n === 1 ? "" : "s"}`)(data.exams.filter((x) => x.date.startsWith(m)).length), " \xB7 ", ((n) => `${n} deadline${n === 1 ? "" : "s"}`)(data.tasks.filter((x) => x.due.startsWith(m)).length), " \xB7 ", fmtH(monthMin), " studied this month")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => shift(-1), "aria-label": "Previous month" }, /* @__PURE__ */ React.createElement(Icon, { n: "left" })), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => {
      setM(t.slice(0, 7));
      setSel(t);
    } }, "Today"), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => shift(1), "aria-label": "Next month" }, /* @__PURE__ */ React.createElement(Icon, { n: "right" })))), /* @__PURE__ */ React.createElement("div", { className: "calWrap" }, /* @__PURE__ */ React.createElement("div", { className: "cal" }, order(S.weekStart).map((i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "wd" }, DAYS[i])), cells.slice(0, rows * 7).map((d) => {
      const x = by(d);
      const ev = [...x.exams.map((e) => ({ k: "e", e })), ...x.tasks.map((e) => ({ k: "t", e }))];
      return /* @__PURE__ */ React.createElement("button", { key: d, className: "d" + (d.slice(0, 7) !== m ? " out" : "") + (d === t ? " today" : "") + (d === sel ? " sel" : ""), onClick: () => setSel(d), "aria-label": fmtD(d, { weekday: "long", day: "numeric", month: "long" }) + (ev.length ? `, ${ev.length} items` : "") }, /* @__PURE__ */ React.createElement("span", { className: "n" }, parse(d).getDate()), x.min > 0 && /* @__PURE__ */ React.createElement("span", { className: "studied", style: { width: clamp(x.min / 6, 6, 30) }, title: fmtH(x.min) + " studied" }), ev.slice(0, 3).map((v, i) => v.k === "e" ? /* @__PURE__ */ React.createElement("span", { key: i, className: "ev", style: { background: sub(v.e.subj).color } }, v.e.title) : /* @__PURE__ */ React.createElement("span", { key: i, className: "ev task" + (v.e.status === "done" ? " done" : ""), style: { borderLeftColor: sub(v.e.subj).color } }, v.e.title)), ev.length > 3 && /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, "+", ev.length - 3, " more"), /* @__PURE__ */ React.createElement("span", { className: "dots" }, ev.slice(0, 4).map((v, i) => /* @__PURE__ */ React.createElement("i", { key: i, style: { background: v.k === "e" ? "var(--coral)" : sub(v.e.subj).color } }))));
    })), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, fmtD(sel, { weekday: "long", day: "numeric", month: "long" }))), /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("button", { className: "btn sm pri", onClick: () => open("task", null, { due: sel }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Task"), /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => open("exam", null, { date: sel }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Exam"), /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => open("session", null, { date: sel }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Study")), D.exams.map((x) => /* @__PURE__ */ React.createElement("div", { key: x.id, className: "item clickable", onClick: () => open("exam", x) }, /* @__PURE__ */ React.createElement("span", { className: "vbar", style: { background: "var(--coral)" } }), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b" }, x.title), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, "Exam \xB7 ", x.time, x.place ? ` \xB7 ${x.place}` : "")))), D.tasks.length > 0 && /* @__PURE__ */ React.createElement("ul", { className: "list" }, D.tasks.map((x) => /* @__PURE__ */ React.createElement(TaskRow, { key: x.id, t: x, ctx }))), cls.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h3", { style: { margin: "16px 0 6px" } }, "Classes"), /* @__PURE__ */ React.createElement("ul", { className: "list" }, cls.map((c) => /* @__PURE__ */ React.createElement("li", { key: c.id, className: "item" }, /* @__PURE__ */ React.createElement("div", { className: "time b small", style: { width: 48 } }, c.start), /* @__PURE__ */ React.createElement("span", { className: "dot", style: { background: sub(c.subj).color } }), /* @__PURE__ */ React.createElement("span", { className: "grow small" }, sub(c.subj).name, " \xB7 ", c.kind))))), D.min > 0 && /* @__PURE__ */ React.createElement("p", { className: "small muted", style: { marginBottom: 0 } }, "Studied ", fmtH(D.min), " this day."), !D.exams.length && !D.tasks.length && !cls.length && !D.min && /* @__PURE__ */ React.createElement("div", { className: "empty" }, "Nothing on this day."))));
  }
  function Timetable(ctx) {
    const { data, sub, open } = ctx;
    const S = data.settings, td = wd(today()), days = order(S.weekStart);
    const [, tick] = useState(0);
    useEffect(() => {
      const i = setInterval(() => tick((x) => x + 1), 6e4);
      return () => clearInterval(i);
    }, []);
    const [sel, setSel] = useState(td);
    const st = liveClasses(data).map((c) => mins(c.start)), en = liveClasses(data).map((c) => mins(c.end));
    const h0 = Math.min(8, ...st.map((m) => Math.floor(m / 60))), h1 = Math.max(17, ...en.map((m) => Math.ceil(m / 60)));
    const H = 60, nm = nowMin();
    const weekly = liveClasses(data).reduce((a, c) => a + mins(c.end) - mins(c.start), 0);
    const kinds = KINDS.map((k) => [k, liveClasses(data).filter((c) => c.kind === k).length]).filter((x) => x[1]);
    const next = (() => {
      for (let k = 0; k < 7; k++) {
        const d = (td + k) % 7;
        const c = liveClasses(data).filter((x) => x.day === d && (k > 0 || mins(x.start) > nm)).sort((a, b) => mins(a.start) - mins(b.start))[0];
        if (c) return { c, k };
      }
      return null;
    })();
    const addAt = (day, e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const m = h0 * 60 + Math.floor((e.clientY - r.top) / H * 2) * 30;
      open("class", null, { day, start: hhmm(m), end: hhmm(Math.min(m + 90, 23 * 60 + 59)) });
    };
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Timetable"), /* @__PURE__ */ React.createElement("p", null, liveClasses(data).length, " classes \xB7 ", fmtH(weekly), " a week", kinds.length ? " \xB7 " + kinds.map(([k, n]) => `${n} ${k.toLowerCase()}${n > 1 ? "s" : ""}`).join(", ") : "")), /* @__PURE__ */ React.createElement("div", { className: "row" }, next && /* @__PURE__ */ React.createElement("span", { className: "tag", style: { padding: "8px 14px" } }, /* @__PURE__ */ React.createElement("i", { className: "dot", style: { background: sub(next.c.subj).color } }), "Next: ", sub(next.c.subj).name, ", ", next.k === 0 ? "today" : next.k === 1 ? "tomorrow" : DAYS_L[next.c.day], " at ", next.c.start), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => open("class") }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Add class"))), /* @__PURE__ */ React.createElement("div", { className: "ttScroll" }, /* @__PURE__ */ React.createElement("div", { className: "tt", style: { gridTemplateColumns: `56px repeat(7,minmax(0,1fr))` } }, /* @__PURE__ */ React.createElement("div", { className: "dh", style: { borderLeft: 0 } }), days.map((i) => {
      const n = liveClasses(data).filter((c) => c.day === i).length;
      return /* @__PURE__ */ React.createElement("div", { key: i, className: "dh" + (i === td ? " now" : "") }, DAYS[i], /* @__PURE__ */ React.createElement("small", null, n ? `${n} class${n > 1 ? "es" : ""}` : "free"));
    }), /* @__PURE__ */ React.createElement("div", { className: "hrs", style: { height: (h1 - h0) * H } }, [...Array(h1 - h0)].map((_, k) => /* @__PURE__ */ React.createElement("span", { key: k, style: { top: k * H + 10 } }, pad(h0 + k), ":00"))), days.map((i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "col" + (i === td ? " today" : ""), style: { height: (h1 - h0) * H }, onClick: (e) => e.target === e.currentTarget && addAt(i, e), title: "Click an empty slot to add a class" }, liveClasses(data).filter((c) => c.day === i).map((c) => {
      const s = sub(c.subj);
      const top = (mins(c.start) - h0 * 60) / 60 * H, ht = Math.max(28, (mins(c.end) - mins(c.start)) / 60 * H - 3);
      return /* @__PURE__ */ React.createElement("button", { key: c.id, className: "blk" + (i === td && mins(c.end) <= nm ? " past" : ""), style: { top, height: ht, background: s.color }, onClick: () => open("class", c) }, /* @__PURE__ */ React.createElement("b", { className: "ellip" }, s.name), c.start, "\u2013", c.end, ht > 58 && c.room ? /* @__PURE__ */ React.createElement("div", { className: "ellip" }, c.room) : null, ht > 78 && /* @__PURE__ */ React.createElement("span", { className: "k" }, KIND_S[c.kind] || c.kind));
    }), i === td && nm >= h0 * 60 && nm <= h1 * 60 && /* @__PURE__ */ React.createElement("div", { className: "tnow", style: { top: (nm - h0 * 60) / 60 * H } }))))), /* @__PURE__ */ React.createElement("p", { className: "tiny muted", style: { marginTop: 10 } }, "Tip: click any empty slot to add a class at that time."), /* @__PURE__ */ React.createElement("div", { className: "ttList" }, /* @__PURE__ */ React.createElement("div", { className: "chips", style: { marginBottom: 14 } }, days.map((i) => /* @__PURE__ */ React.createElement("button", { key: i, className: "chip" + (sel === i ? " on" : ""), onClick: () => setSel(i) }, DAYS[i], i === td ? " \xB7 today" : ""))), /* @__PURE__ */ React.createElement("div", { className: "card" }, (() => {
      const L = liveClasses(data).filter((c) => c.day === sel).sort((a, b) => mins(a.start) - mins(b.start));
      return L.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, L.map((c) => {
        const s = sub(c.subj);
        return /* @__PURE__ */ React.createElement("li", { key: c.id, className: "item clickable", onClick: () => open("class", c) }, /* @__PURE__ */ React.createElement("div", { className: "time b", style: { width: 52 } }, c.start, /* @__PURE__ */ React.createElement("div", { className: "tiny muted" }, c.end)), /* @__PURE__ */ React.createElement("span", { className: "vbar", style: { background: s.color } }), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b" }, s.name), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, c.kind, c.room ? ` \xB7 ${c.room}` : "")));
      })) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No classes on ", DAYS_L[sel], ".", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("button", { className: "btn sm", style: { marginTop: 10 }, onClick: () => open("class", null, { day: sel }) }, "Add one"));
    })())));
  }
  function Tasks(ctx) {
    const { data, commit, sub, open, setStatus, put } = ctx;
    const [mode, setMode] = useState(() => {
      try {
        return localStorage.getItem("ssh-taskview") || "board";
      } catch (e) {
        return "board";
      }
    });
    useEffect(() => {
      try {
        localStorage.setItem("ssh-taskview", mode);
      } catch (e) {
      }
    }, [mode]);
    const [q, setQ] = useState("");
    const [fs, setFs] = useState("all");
    const [txt, setTxt] = useState("");
    const [drag, setDrag] = useState(null);
    const [over, setOver] = useState(null);
    const p = parseQuick(txt, data.subjects);
    const add = (e) => {
      e.preventDefault();
      if (!p.title) return;
      put("tasks", { title: p.title, subj: p.subj || (fs !== "all" ? fs : firstMod(data)), due: p.due || addDays(today(), 1), priority: p.priority || "med", status: "todo", subtasks: [], notes: "" });
      setTxt("");
      ctx.say("Task added");
    };
    const list = data.tasks.filter((t) => (fs === "all" || t.subj === fs) && t.title.toLowerCase().includes(q.toLowerCase()));
    const sorted = (a) => [...a].sort((x, y) => x.due.localeCompare(y.due) || { high: 0, med: 1, low: 2 }[x.priority] - { high: 0, med: 1, low: 2 }[y.priority]);
    const doneN = data.tasks.filter((t) => t.status === "done").length;
    const move = (t, dir, e) => {
      const i = STATUS.findIndex((s) => s[0] === t.status);
      const n = STATUS[clamp(i + dir, 0, 2)][0];
      if (n !== t.status) setStatus(t, n, e);
    };
    const groups = (() => {
      const t = today(), o = sorted(list.filter((x) => x.status !== "done"));
      return [["Overdue", o.filter((x) => diff(x.due, t) < 0)], ["Today", o.filter((x) => diff(x.due, t) === 0)], ["This week", o.filter((x) => diff(x.due, t) > 0 && diff(x.due, t) <= 7)], ["Later", o.filter((x) => diff(x.due, t) > 7)], ["Done", list.filter((x) => x.status === "done")]].filter((g) => g[1].length);
    })();
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Tasks and deadlines"), /* @__PURE__ */ React.createElement("p", null, data.tasks.length - doneN, " open \xB7 ", doneN, " done \xB7 drag cards between columns")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("div", { className: "seg", role: "tablist" }, /* @__PURE__ */ React.createElement("button", { className: mode === "board" ? "on" : "", onClick: () => setMode("board") }, "Board"), /* @__PURE__ */ React.createElement("button", { className: mode === "list" ? "on" : "", onClick: () => setMode("list") }, "List")), doneN > 0 && /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => commit((d) => ({ ...d, tasks: d.tasks.filter((t) => t.status !== "done") }), `${doneN} completed tasks cleared`) }, "Clear done"))), /* @__PURE__ */ React.createElement("form", { className: "card quick", style: { marginBottom: 18 }, onSubmit: add }, /* @__PURE__ */ React.createElement("div", { className: "in" }, /* @__PURE__ */ React.createElement("input", { value: txt, onChange: (e) => setTxt(e.target.value), placeholder: "Type a task \u2014 try \u201CTP4 linked lists friday #asd !high\u201D", "aria-label": "Quick add task" }), /* @__PURE__ */ React.createElement("button", { className: "btn pri" }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Add"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn", onClick: () => open("task") }, "Details")), /* @__PURE__ */ React.createElement("div", { className: "parse" }, txt.trim() ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, "Will create:"), /* @__PURE__ */ React.createElement("span", { className: "tag" }, p.title || "\u2026"), /* @__PURE__ */ React.createElement(Tag, { s: sub(p.subj || (fs !== "all" ? fs : firstMod(data))) }), /* @__PURE__ */ React.createElement("span", { className: "tag" }, relDue(p.due || addDays(today(), 1))[0]), /* @__PURE__ */ React.createElement("span", { className: "tag pr-" + (p.priority || "med") }, PRI[p.priority || "med"], " priority")) : /* @__PURE__ */ React.createElement("span", { className: "tiny muted" }, "Smart add understands ", /* @__PURE__ */ React.createElement("b", null, "today"), ", ", /* @__PURE__ */ React.createElement("b", null, "tomorrow"), ", weekdays, ", /* @__PURE__ */ React.createElement("b", null, "in 3 days"), ", ", /* @__PURE__ */ React.createElement("b", null, "12/5"), ", ", /* @__PURE__ */ React.createElement("b", null, "#module"), " (name or code) and ", /* @__PURE__ */ React.createElement("b", null, "!high"), " / ", /* @__PURE__ */ React.createElement("b", null, "!low"), "."))), /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginBottom: 16, justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("div", { className: "chips" }, /* @__PURE__ */ React.createElement("button", { className: "chip" + (fs === "all" ? " on" : ""), onClick: () => setFs("all") }, "All"), data.subjects.filter((s) => !s.archived).map((s) => /* @__PURE__ */ React.createElement("button", { key: s.id, className: "chip" + (fs === s.id ? " on" : ""), onClick: () => setFs(s.id) }, /* @__PURE__ */ React.createElement("i", { className: "dot", style: { background: s.color } }), s.name))), /* @__PURE__ */ React.createElement("input", { type: "search", style: { maxWidth: 260 }, placeholder: "Search tasks", value: q, onChange: (e) => setQ(e.target.value), "aria-label": "Search tasks" })), mode === "board" ? /* @__PURE__ */ React.createElement("div", { className: "board" }, STATUS.map(([k, l]) => {
      const items = sorted(list.filter((t) => t.status === k));
      return /* @__PURE__ */ React.createElement(
        "div",
        {
          key: k,
          className: "lane" + (over === k ? " over" : ""),
          onDragOver: (e) => {
            e.preventDefault();
            setOver(k);
          },
          onDragLeave: (e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setOver(null);
          },
          onDrop: (e) => {
            e.preventDefault();
            setOver(null);
            const t = data.tasks.find((x) => x.id === drag);
            if (t && t.status !== k) setStatus(t, k, e.nativeEvent);
            setDrag(null);
          }
        },
        /* @__PURE__ */ React.createElement("h3", null, /* @__PURE__ */ React.createElement("span", { className: "dot", style: { background: k === "todo" ? "var(--mute)" : k === "doing" ? "var(--pri)" : "var(--ok)", width: 10, height: 10, margin: 0, padding: 0 } }), l, /* @__PURE__ */ React.createElement("span", null, items.length)),
        items.map((t) => {
          const s = sub(t.subj), [rd, rc] = relDue(t.due), st = t.subtasks.length, sd = t.subtasks.filter((x) => x.done).length;
          return /* @__PURE__ */ React.createElement(
            "div",
            {
              key: t.id,
              className: "tcard" + (drag === t.id ? " drag" : "") + (k === "done" ? " done" : ""),
              style: { "--c": s.color },
              draggable: true,
              onDragStart: (e) => {
                setDrag(t.id);
                e.dataTransfer.effectAllowed = "move";
                try {
                  e.dataTransfer.setData("text/plain", t.id);
                } catch (er) {
                }
              },
              onDragEnd: () => {
                setDrag(null);
                setOver(null);
              },
              onClick: () => open("task", t)
            },
            /* @__PURE__ */ React.createElement("div", { className: "ttl" }, t.title),
            /* @__PURE__ */ React.createElement("div", { className: "foot" }, /* @__PURE__ */ React.createElement(Tag, { s }), k !== "done" && /* @__PURE__ */ React.createElement("span", { className: "due " + rc }, rd), t.priority === "high" && k !== "done" && /* @__PURE__ */ React.createElement("span", { className: "tiny b pr-high" }, "!"), /* @__PURE__ */ React.createElement("span", { className: "mv", onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("button", { className: "iconbtn", style: { width: 34, height: 34 }, disabled: k === "todo", onClick: (e) => move(t, -1, e.nativeEvent), "aria-label": "Move left" }, /* @__PURE__ */ React.createElement(Icon, { n: "left" })), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", style: { width: 34, height: 34 }, disabled: k === "done", onClick: (e) => move(t, 1, e.nativeEvent), "aria-label": "Move right" }, /* @__PURE__ */ React.createElement(Icon, { n: "right" })))),
            st > 0 && /* @__PURE__ */ React.createElement("div", { className: "subp" }, /* @__PURE__ */ React.createElement("span", null, sd, "/", st), /* @__PURE__ */ React.createElement("div", { className: "meter" }, /* @__PURE__ */ React.createElement("i", { style: { width: sd / st * 100 + "%", background: s.color } })))
          );
        }),
        !items.length && /* @__PURE__ */ React.createElement("div", { className: "empty", style: { padding: 16 } }, k === "done" ? "Drop finished tasks here" : "Nothing here")
      );
    })) : /* @__PURE__ */ React.createElement("div", { className: "grid" }, groups.map(([g, items]) => /* @__PURE__ */ React.createElement("section", { key: g, className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", { style: g === "Overdue" ? { color: "var(--coral)" } : null }, g), /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, items.length)), /* @__PURE__ */ React.createElement("ul", { className: "list" }, items.map((t) => /* @__PURE__ */ React.createElement(TaskRow, { key: t.id, t, ctx }))))), !groups.length && /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No tasks match.")));
  }
  function Exams(ctx) {
    const { data, sub, open, put } = ctx;
    const t = today();
    const up = data.exams.filter((x) => diff(x.date, t) >= 0).sort((a, b) => a.date.localeCompare(b.date));
    const past = data.exams.filter((x) => diff(x.date, t) < 0).sort((a, b) => b.date.localeCompare(a.date));
    const toggle = (x, id) => put("exams", { ...x, topics: x.topics.map((k) => k.id === id ? { ...k, done: !k.done } : k) });
    const plan = (x) => {
      const n = Math.max(1, diff(x.date, t));
      const left = x.topics.filter((k) => !k.done).length;
      return left ? `${left} topic${left > 1 ? "s" : ""} left \u2014 about ${Math.ceil(left / n * 10) / 10} per day` : "All topics revised. You\u2019re ready.";
    };
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Exams"), /* @__PURE__ */ React.createElement("p", null, up.length, " upcoming", up[0] ? ` \xB7 next in ${diff(up[0].date, t)} days` : "", " \xB7 tick topics as you revise them")), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => open("exam") }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Add exam")), up.length ? /* @__PURE__ */ React.createElement("div", { className: "grid g2" }, up.map((x) => {
      const s = sub(x.subj), n = diff(x.date, t), r = readiness(x), studied = sumMin(data.sessions.filter((z) => z.subj === x.subj && diff(t, z.date) < 14));
      return /* @__PURE__ */ React.createElement("section", { key: x.id, className: "card examCard" + (n <= 3 ? " urgent" : "") }, /* @__PURE__ */ React.createElement("div", { className: "bigCd", style: { background: s.color } }, /* @__PURE__ */ React.createElement("b", null, n), /* @__PURE__ */ React.createElement("span", null, n === 0 ? "today!" : n === 1 ? "day left" : "days left")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { alignItems: "flex-start" } }, /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("h3", { style: { fontSize: 17 } }, x.title), /* @__PURE__ */ React.createElement("div", { className: "muted small", style: { marginTop: 4 } }, s.name, " \xB7 ", fmtD(x.date, { weekday: "long", day: "numeric", month: "long" }), " \xB7 ", x.time, x.place ? ` \xB7 ${x.place}` : "")), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => open("exam", x), "aria-label": "Edit exam" }, /* @__PURE__ */ React.createElement(Icon, { n: "edit" }))), /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { margin: "14px 0 6px" } }, /* @__PURE__ */ React.createElement(Ring, { pct: r, size: 52, stroke: 6, color: s.color }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12 } }, r, "%")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "b small" }, "Readiness"), /* @__PURE__ */ React.createElement("div", { className: "tiny muted" }, plan(x)), /* @__PURE__ */ React.createElement("div", { className: "tiny muted" }, fmtH(studied), " studied in the last 2 weeks"))), x.topics.length > 0 ? /* @__PURE__ */ React.createElement("ul", { className: "list topics" }, x.topics.map((k) => /* @__PURE__ */ React.createElement("li", { key: k.id, className: "item" + (k.done ? " done" : "") }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "check", checked: k.done, onChange: () => toggle(x, k.id), "aria-label": k.t }), /* @__PURE__ */ React.createElement("span", { className: "ttl small b" }, k.t)))) : /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => open("exam", x) }, "Add topics to track your revision")));
    })) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No upcoming exams. Add one to start a countdown and a revision checklist."), past.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", { style: { margin: "34px 0 14px" } }, "Past exams"), /* @__PURE__ */ React.createElement("div", { className: "card" }, /* @__PURE__ */ React.createElement("ul", { className: "list" }, past.map((x) => /* @__PURE__ */ React.createElement("li", { key: x.id, className: "item clickable", onClick: () => open("exam", x) }, /* @__PURE__ */ React.createElement("span", { className: "dot", style: { background: sub(x.subj).color } }), /* @__PURE__ */ React.createElement("span", { className: "grow b" }, x.title), /* @__PURE__ */ React.createElement("span", { className: "muted small" }, fmtD(x.date))))))));
  }
  function inline(s, key = "") {
    const parts = s.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*|==[^=]+==)/g);
    return parts.map((p, i) => p.startsWith("**") && p.endsWith("**") && p.length > 4 ? /* @__PURE__ */ React.createElement("strong", { key: key + i }, p.slice(2, -2)) : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? /* @__PURE__ */ React.createElement("code", { key: key + i }, p.slice(1, -1)) : p.startsWith("==") && p.endsWith("==") && p.length > 4 ? /* @__PURE__ */ React.createElement("mark", { key: key + i }, p.slice(2, -2)) : p.startsWith("*") && p.endsWith("*") && p.length > 2 ? /* @__PURE__ */ React.createElement("em", { key: key + i }, p.slice(1, -1)) : p);
  }
  function Markdown({ text, onToggle }) {
    const lines = text.split("\n");
    const out = [];
    let list = null;
    let code = null;
    const flush = () => {
      if (list) {
        out.push(list.ordered ? /* @__PURE__ */ React.createElement("ol", { key: "l" + out.length }, list.items) : /* @__PURE__ */ React.createElement("ul", { key: "l" + out.length }, list.items));
        list = null;
      }
    };
    lines.forEach((ln, i) => {
      let m;
      if (/^\s*```/.test(ln)) {
        flush();
        if (code) {
          out.push(/* @__PURE__ */ React.createElement("pre", { key: i }, /* @__PURE__ */ React.createElement("code", null, code.join("\n"))));
          code = null;
        } else code = [];
        return;
      }
      if (code) {
        code.push(ln);
        return;
      }
      if (m = ln.match(/^\s*[-*]\s\[( |x|X)\]\s?(.*)$/)) {
        flush();
        out.push(/* @__PURE__ */ React.createElement("label", { key: i, className: "todo" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "check", checked: m[1] !== " ", onChange: () => onToggle(i) }), /* @__PURE__ */ React.createElement("span", { style: m[1] !== " " ? { textDecoration: "line-through", color: "var(--mute)" } : null }, inline(m[2], i))));
      } else if (m = ln.match(/^(#{1,3})\s+(.*)$/)) {
        flush();
        const T = "h" + m[1].length;
        out.push(React.createElement(T, { key: i }, inline(m[2], i)));
      } else if (m = ln.match(/^\s*[-*]\s+(.*)$/)) {
        if (!list || list.ordered) {
          flush();
          list = { ordered: false, items: [] };
        }
        list.items.push(/* @__PURE__ */ React.createElement("li", { key: i }, inline(m[1], i)));
      } else if (m = ln.match(/^\s*\d+[.)]\s+(.*)$/)) {
        if (!list || !list.ordered) {
          flush();
          list = { ordered: true, items: [] };
        }
        list.items.push(/* @__PURE__ */ React.createElement("li", { key: i }, inline(m[1], i)));
      } else if (/\s::\s/.test(ln)) {
        flush();
        const [q, ...a] = ln.split(/\s::\s/);
        out.push(/* @__PURE__ */ React.createElement("div", { key: i, className: "qa" }, /* @__PURE__ */ React.createElement("div", null, inline(q.trim(), i)), /* @__PURE__ */ React.createElement("div", null, inline(a.join(" :: ").trim(), i + "a"))));
      } else if (!ln.trim()) {
        flush();
      } else {
        flush();
        out.push(/* @__PURE__ */ React.createElement("p", { key: i }, inline(ln, i)));
      }
    });
    flush();
    if (code) out.push(/* @__PURE__ */ React.createElement("pre", { key: "end" }, /* @__PURE__ */ React.createElement("code", null, code.join("\n"))));
    return /* @__PURE__ */ React.createElement("div", { className: "md" }, out.length ? out : /* @__PURE__ */ React.createElement("p", { className: "muted" }, "Nothing written yet."));
  }
  function Notes(ctx) {
    const { data, commit, sub } = ctx;
    const [q, setQ] = useState("");
    const [fs, setFs] = useState("all");
    const [cur, setCur] = useState(() => {
      let id = null;
      try {
        id = sessionStorage.getItem("ssh-note");
        sessionStorage.removeItem("ssh-note");
      } catch (e) {
      }
      return id;
    });
    const [mode, setMode] = useState("write");
    const list = data.notes.filter((n) => (fs === "all" || n.subj === fs) && (n.title + " " + n.body).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.pinned - a.pinned || b.updated - a.updated);
    const note = data.notes.find((n) => n.id === cur) || list[0];
    const edit = (p) => commit((d) => ({ ...d, notes: d.notes.map((n) => n.id === note.id ? { ...n, ...p, updated: Date.now() } : n) }));
    const create = () => {
      const n = { id: uid(), title: "", body: "", subj: fs !== "all" ? fs : firstMod(data), pinned: false, updated: Date.now() };
      commit((d) => ({ ...d, notes: [n, ...d.notes] }));
      setCur(n.id);
      setQ("");
      setMode("write");
    };
    const words = note ? (note.body.trim().match(/\S+/g) || []).length : 0;
    const qa = note ? qaOf(note.body) : [];
    const fresh = qa.filter((x) => !data.cards.some((c) => c.q === x.q));
    const toCards = () => {
      commit((d) => ({ ...d, cards: [...d.cards, ...fresh.map((x) => ({ id: uid(), subj: note.subj, q: x.q, a: x.a, box: 1, due: today() }))] }));
      ctx.say(`${fresh.length} flashcard${fresh.length > 1 ? "s" : ""} created`);
    };
    const toggleLine = (i) => {
      const L = note.body.split("\n");
      L[i] = L[i].replace(/\[( |x|X)\]/, (m) => m === "[ ]" ? "[x]" : "[ ]");
      edit({ body: L.join("\n") });
    };
    const ins = (a, b = "") => {
      const ta = document.getElementById("note-body");
      if (!ta) return;
      const s = ta.selectionStart, e = ta.selectionEnd, v = note.body;
      const nv = v.slice(0, s) + a + v.slice(s, e) + b + v.slice(e);
      edit({ body: nv });
      requestAnimationFrame(() => {
        ta.focus();
        ta.selectionStart = s + a.length;
        ta.selectionEnd = e + a.length;
      });
    };
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Notes"), /* @__PURE__ */ React.createElement("p", null, data.notes.length, " notes \xB7 saved as you type \xB7 write ", /* @__PURE__ */ React.createElement("b", null, "question :: answer"), " to make flashcards")), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: create }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "New note")), /* @__PURE__ */ React.createElement("div", { className: "notes" }, /* @__PURE__ */ React.createElement("div", { className: "nl" }, /* @__PURE__ */ React.createElement("input", { type: "search", placeholder: "Search notes", value: q, onChange: (e) => setQ(e.target.value), "aria-label": "Search notes" }), /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: fs, onChange: setFs, all: true }), list.map((n) => /* @__PURE__ */ React.createElement("button", { key: n.id, className: "nb" + (note && n.id === note.id ? " on" : ""), onClick: () => setCur(n.id) }, /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { gap: 8 } }, /* @__PURE__ */ React.createElement("span", { className: "dot", style: { background: sub(n.subj).color } }), /* @__PURE__ */ React.createElement("b", { className: "ellip grow" }, n.title || "Untitled"), n.pinned && /* @__PURE__ */ React.createElement(Icon, { n: "pin", width: "15", height: "15", style: { color: "var(--pri)", flex: "none" } })), /* @__PURE__ */ React.createElement("p", null, n.body.replace(/[#*`=]/g, "") || "Empty note"))), !list.length && /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No notes found.")), note ? /* @__PURE__ */ React.createElement("div", { className: "card editor" }, /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 160px", maxWidth: 240 } }, /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: note.subj, onChange: (v) => edit({ subj: v }) })), /* @__PURE__ */ React.createElement("div", { className: "seg" }, /* @__PURE__ */ React.createElement("button", { className: mode === "write" ? "on" : "", onClick: () => setMode("write") }, "Write"), /* @__PURE__ */ React.createElement("button", { className: mode === "read" ? "on" : "", onClick: () => setMode("read") }, "Preview")), /* @__PURE__ */ React.createElement("span", { className: "grow" }), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => edit({ pinned: !note.pinned }), "aria-label": note.pinned ? "Unpin" : "Pin", title: note.pinned ? "Unpin" : "Pin", style: note.pinned ? { color: "var(--pri)" } : null }, /* @__PURE__ */ React.createElement(Icon, { n: "pin" })), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => {
      ctx.del("notes", note.id, "Note");
      setCur(null);
    }, "aria-label": "Delete note", title: "Delete" }, /* @__PURE__ */ React.createElement(Icon, { n: "trash" }))), /* @__PURE__ */ React.createElement("input", { className: "ttlIn", placeholder: "Title", value: note.title, onChange: (e) => edit({ title: e.target.value }), "aria-label": "Note title" }), mode === "write" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "row", style: { gap: 4, margin: "4px 0 6px" } }, [["B", "**", "**"], ["I", "*", "*"], ["H", "## ", ""], ["\u2022", "- ", ""], ["\u2610", "- [ ] ", ""], ["Code", "`", "`"], ["Mark", "==", "=="], ["{ }", "```\n", "\n```"], ["Q :: A", "", " :: "]].map(([l, a, b]) => /* @__PURE__ */ React.createElement("button", { key: l, className: "btn sm ghost", onClick: () => ins(a, b), style: { fontWeight: l === "B" ? 900 : 700, fontStyle: l === "I" ? "italic" : "normal" } }, l))), /* @__PURE__ */ React.createElement("textarea", { id: "note-body", placeholder: "Start writing\u2026 Use # for headings, - for lists, - [ ] for checklists.", value: note.body, onChange: (e) => edit({ body: e.target.value }), "aria-label": "Note text" })) : /* @__PURE__ */ React.createElement(Markdown, { text: note.body, onToggle: toggleLine }), /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginTop: 10, justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", { className: "tiny muted" }, words, " words \xB7 ", Math.max(1, Math.round(words / 200)), " min read \xB7 edited ", new Date(note.updated).toLocaleString(void 0, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })), qa.length > 0 && /* @__PURE__ */ React.createElement("button", { className: "btn sm sun", disabled: !fresh.length, onClick: toCards }, /* @__PURE__ */ React.createElement(Icon, { n: "cards" }), fresh.length ? `Make ${fresh.length} flashcard${fresh.length > 1 ? "s" : ""}` : "Flashcards created"))) : /* @__PURE__ */ React.createElement("div", { className: "empty", style: { alignSelf: "start" } }, "Create your first note.")));
  }
  function Flashcards(ctx) {
    const { data, commit, sub, open } = ctx;
    const t = today();
    const [session, setSession] = useState(null);
    const [deck, setDeck] = useState(null);
    const start = (subj, all) => {
      let c = data.cards.filter((x) => (!subj || x.subj === subj) && (all || diff(x.due, t) <= 0));
      c = c.sort(() => Math.random() - 0.5);
      if (!c.length) {
        ctx.say("Nothing due here. Try \u201CPractise all\u201D.");
        return;
      }
      setSession({ q: c.map((x) => x.id), i: 0, flip: false, done: 0, stats: { 1: 0, 2: 0, 3: 0, 4: 0 }, again: /* @__PURE__ */ new Set() });
    };
    useEffect(() => {
      let v = null;
      try {
        v = sessionStorage.getItem("ssh-study");
        sessionStorage.removeItem("ssh-study");
      } catch (e) {
      }
      if (v === "due") start(null, false);
      else if (v && v.startsWith("mod:")) {
        const sid = v.slice(4);
        start(sid, !data.cards.some((c) => c.subj === sid && diff(c.due, t) <= 0));
      }
    }, []);
    const decks = data.subjects.map((s) => {
      const c = data.cards.filter((x) => x.subj === s.id);
      return { s, n: c.length, due: c.filter((x) => diff(x.due, t) <= 0).length, m: c.length ? Math.round(c.filter((x) => x.box >= 4).length / c.length * 100) : 0 };
    }).filter((d) => d.n);
    const totalDue = data.cards.filter((x) => diff(x.due, t) <= 0).length;
    if (session) return /* @__PURE__ */ React.createElement(StudySession, { ctx, session, setSession });
    const dk = deck && data.subjects.find((s) => s.id === deck);
    const dCards = dk ? data.cards.filter((c) => c.subj === deck) : [];
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Flashcards"), /* @__PURE__ */ React.createElement("p", null, data.cards.length, " cards \xB7 ", totalDue, " due today \xB7 spaced repetition shows hard cards more often")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => open("card", null, deck ? { subj: deck } : {}) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "New card"), /* @__PURE__ */ React.createElement("button", { className: "btn sun", disabled: !totalDue, onClick: () => start(null, false) }, /* @__PURE__ */ React.createElement(Icon, { n: "play" }), "Review ", totalDue, " due"))), decks.length ? /* @__PURE__ */ React.createElement("div", { className: "decks" }, decks.map((d) => /* @__PURE__ */ React.createElement("button", { key: d.s.id, className: "deck", style: { background: d.s.color, outline: deck === d.s.id ? "3px solid var(--sun)" : "none", outlineOffset: 3 }, onClick: () => setDeck(deck === d.s.id ? null : d.s.id) }, /* @__PURE__ */ React.createElement("h3", null, d.s.name), /* @__PURE__ */ React.createElement("div", { className: "meta" }, d.n, " cards \xB7 ", d.due, " due", /* @__PURE__ */ React.createElement("div", { className: "meter" }, /* @__PURE__ */ React.createElement("i", { style: { width: d.m + "%" } })), /* @__PURE__ */ React.createElement("div", { className: "tiny", style: { marginTop: 6, opacity: 0.9 } }, d.m, "% mastered"))))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No flashcards yet. Create one, or write ", /* @__PURE__ */ React.createElement("b", null, "question :: answer"), " lines in a note and turn them into cards."), dk && /* @__PURE__ */ React.createElement("section", { className: "card fade", style: { marginTop: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, dk.name, " deck"), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => start(deck, true) }, "Practise all ", dCards.length), /* @__PURE__ */ React.createElement("button", { className: "btn sm sun", disabled: !dCards.some((c) => diff(c.due, t) <= 0), onClick: () => start(deck, false) }, "Review due"))), /* @__PURE__ */ React.createElement("div", { className: "scroll" }, /* @__PURE__ */ React.createElement("table", { className: "g" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Question"), /* @__PURE__ */ React.createElement("th", null, "Answer"), /* @__PURE__ */ React.createElement("th", { className: "n" }, "Level"), /* @__PURE__ */ React.createElement("th", { className: "n" }, "Next review"))), /* @__PURE__ */ React.createElement("tbody", null, dCards.map((c) => /* @__PURE__ */ React.createElement("tr", { key: c.id, className: "clickable", onClick: () => open("card", c) }, /* @__PURE__ */ React.createElement("td", { className: "b" }, c.q), /* @__PURE__ */ React.createElement("td", null, c.a), /* @__PURE__ */ React.createElement("td", { className: "n" }, "\u25CF".repeat(c.box), "\u25CB".repeat(Math.max(0, 5 - c.box))), /* @__PURE__ */ React.createElement("td", { className: "n" }, diff(c.due, t) <= 0 ? "Due" : relDue(c.due)[0]))))))), /* @__PURE__ */ React.createElement("section", { className: "card", style: { marginTop: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "How it works")), /* @__PURE__ */ React.createElement("p", { className: "small muted", style: { margin: 0 } }, "Flip a card, then rate how well you knew it. ", /* @__PURE__ */ React.createElement("b", null, "Again"), " brings it back in this session, ", /* @__PURE__ */ React.createElement("b", null, "Hard"), " tomorrow, ", /* @__PURE__ */ React.createElement("b", null, "Good"), " moves it up a level and ", /* @__PURE__ */ React.createElement("b", null, "Easy"), " jumps two. Each level waits longer \u2014 1, 2, 4, 8, then 16 days \u2014 so you spend time on what you don't know yet. Keys: ", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "Space"), " flip, ", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "1"), "\u2013", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "4"), " rate.")));
  }
  function StudySession({ ctx, session, setSession }) {
    const { data, commit, sub } = ctx;
    const t = today();
    const id = session.q[session.i];
    const card = data.cards.find((c) => c.id === id);
    const finished = session.i >= session.q.length || !card;
    const rate = (r) => {
      if (!session.flip) return;
      const c = card;
      let box = c.box || 1, due = t;
      if (r === 1) {
        box = 1;
        due = t;
      } else if (r === 2) {
        due = addDays(t, 1);
      } else if (r === 3) {
        box = Math.min(6, box + 1);
        due = addDays(t, INTERVAL[box - 1] || 1);
      } else {
        box = Math.min(6, box + 2);
        due = addDays(t, INTERVAL[box - 1] || 2);
      }
      commit((d) => ({ ...d, cards: d.cards.map((x) => x.id === c.id ? { ...x, box, due } : x), stats: { ...d.stats, reviews: (d.stats.reviews || 0) + 1 } }));
      const q = [...session.q];
      const again = new Set(session.again);
      if (r === 1 && !again.has(c.id)) {
        q.push(c.id);
        again.add(c.id);
      }
      setSession({ ...session, q, again, i: session.i + 1, flip: false, done: session.done + 1, stats: { ...session.stats, [r]: session.stats[r] + 1 } });
    };
    useEffect(() => {
      if (finished && session.done > 0 && !reduced()) confetti(innerWidth / 2, innerHeight / 2.5, 120);
    }, [finished]);
    useEffect(() => {
      const k = (e) => {
        if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          if (!finished) setSession((s2) => ({ ...s2, flip: !s2.flip }));
        } else if (/^[1-4]$/.test(e.key)) rate(Number(e.key));
        else if (e.key === "Escape") setSession(null);
      };
      addEventListener("keydown", k);
      return () => removeEventListener("keydown", k);
    });
    if (finished) {
      const st = session.stats, tot = session.done || 1;
      return /* @__PURE__ */ React.createElement("div", { className: "study fade" }, /* @__PURE__ */ React.createElement("div", { className: "card", style: { textAlign: "center", padding: 36 } }, /* @__PURE__ */ React.createElement(Ring, { pct: (st[3] + st[4]) / tot * 100, size: 120, stroke: 12, color: "var(--ok)" }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 20 } }, Math.round((st[3] + st[4]) / tot * 100), "%")), /* @__PURE__ */ React.createElement("h1", { style: { marginTop: 18 } }, "Session complete"), /* @__PURE__ */ React.createElement("p", { className: "muted" }, session.done, " reviews \xB7 +", session.done * 2, " XP"), /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "center", margin: "14px 0 22px" } }, [[1, "Again", "var(--coral)"], [2, "Hard", "var(--sun)"], [3, "Good", "var(--pri)"], [4, "Easy", "var(--ok)"]].map(([k, l, c]) => /* @__PURE__ */ React.createElement("span", { key: k, className: "tag", style: { borderLeft: `4px solid ${c}` } }, l, ": ", st[k]))), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => setSession(null) }, "Back to decks")));
    }
    const s = sub(card.subj);
    return /* @__PURE__ */ React.createElement("div", { className: "study fade" }, /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("button", { className: "btn ghost", onClick: () => setSession(null) }, /* @__PURE__ */ React.createElement(Icon, { n: "x" }), "End"), /* @__PURE__ */ React.createElement("span", { className: "b small" }, session.i + 1, " / ", session.q.length), /* @__PURE__ */ React.createElement(Tag, { s })), /* @__PURE__ */ React.createElement("div", { className: "meter", style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("i", { style: { width: session.i / session.q.length * 100 + "%", background: s.color } })), /* @__PURE__ */ React.createElement("div", { className: "flip" + (session.flip ? " on" : ""), onClick: () => setSession({ ...session, flip: !session.flip }), role: "button", tabIndex: "0", "aria-label": session.flip ? "Answer shown, click to see question" : "Click to reveal answer" }, /* @__PURE__ */ React.createElement("div", { className: "in" }, /* @__PURE__ */ React.createElement("div", { className: "face front" }, /* @__PURE__ */ React.createElement("span", { className: "lab" }, "Question"), /* @__PURE__ */ React.createElement("div", { className: "q" }, card.q), /* @__PURE__ */ React.createElement("div", { className: "tiny muted", style: { position: "absolute", bottom: 18 } }, "Tap or press Space to flip")), /* @__PURE__ */ React.createElement("div", { className: "face back", style: { background: s.color } }, /* @__PURE__ */ React.createElement("span", { className: "lab" }, "Answer"), /* @__PURE__ */ React.createElement("div", { className: "a" }, card.a)))), /* @__PURE__ */ React.createElement("div", { className: "rate", style: { opacity: session.flip ? 1 : 0.35, pointerEvents: session.flip ? "auto" : "none" } }, [[1, "Again", "now"], [2, "Hard", "tomorrow"], [3, "Good", `${INTERVAL[Math.min(6, (card.box || 1) + 1) - 1] || 1} days`], [4, "Easy", `${INTERVAL[Math.min(6, (card.box || 1) + 2) - 1] || 2} days`]].map(([k, l, w]) => /* @__PURE__ */ React.createElement("button", { key: k, className: "r" + k, onClick: () => rate(k) }, l, /* @__PURE__ */ React.createElement("small", null, w, " \xB7 key ", k)))));
  }
  function Focus(ctx) {
    const { data, sub, open, timer } = ctx;
    const S = data.settings, t = today();
    const { tm, dur, elapsed, running } = timer;
    const [full, setFull] = useState(false);
    const [wk, setWk] = useState(0);
    const rem = dur ? Math.max(0, dur * 6e4 - elapsed) : elapsed;
    const sec = Math.floor(rem / 1e3);
    const clock = `${sec >= 3600 ? Math.floor(sec / 3600) + ":" : ""}${pad(Math.floor(sec / 60) % 60)}:${pad(sec % 60)}`;
    const pct = dur ? elapsed / (dur * 6e4) * 100 : elapsed / 6e4 % 60 / 60 * 100;
    const R = 130, C = 2 * Math.PI * R;
    const brk = tm.mode === "short" || tm.mode === "long";
    const subj = tm.subj || firstMod(data);
    const openTasks = data.tasks.filter((x) => x.status !== "done" && (!subj || x.subj === subj));
    const w0 = addDays(ws(t, S.weekStart), wk * 7);
    const days = order(S.weekStart).map((d, i) => {
      const ds = addDays(w0, i);
      return { d, ds, m: sumMin(data.sessions.filter((s) => s.date === ds)) };
    });
    const max = Math.max(60, ...days.map((x) => x.m)), total = days.reduce((a, x) => a + x.m, 0), goalDay = (Number(S.goal) || 0) * 60 / 7;
    const bySub = data.subjects.map((s) => ({ s, m: sumMin(data.sessions.filter((x) => x.subj === s.id && diff(x.date, w0) >= 0 && diff(x.date, w0) < 7)) })).filter((x) => x.m).sort((a, b) => b.m - a.m);
    const bMax = Math.max(1, ...bySub.map((x) => x.m));
    const all = sumMin(data.sessions), streak = streakOf(data.sessions);
    const best = (() => {
      const by = {};
      data.sessions.forEach((s) => by[s.date] = (by[s.date] || 0) + s.minutes);
      return Math.max(0, ...Object.values(by));
    })();
    const recent = [...data.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
    useEffect(() => {
      if (!full) return;
      const k = (e) => {
        if (e.key === "Escape") setFull(false);
      };
      addEventListener("keydown", k);
      return () => removeEventListener("keydown", k);
    }, [full]);
    const task = data.tasks.find((x) => x.id === tm.task);
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Focus & study"), /* @__PURE__ */ React.createElement("p", null, streak ? `${streak}-day streak` : "Study today to start a streak", " \xB7 ", fmtH(all), " studied in total \xB7 best day ", fmtH(best))), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => open("session") }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Log time manually")), /* @__PURE__ */ React.createElement("div", { className: "focusGrid" }, /* @__PURE__ */ React.createElement("section", { className: "card focus" + (brk ? " brk" : "") + (full ? " focusFull" : "") }, /* @__PURE__ */ React.createElement("span", { className: "blob", style: { width: 260, height: 260, background: brk ? "#3fd6a0" : "#7b74ff", left: -60, top: -60 } }), /* @__PURE__ */ React.createElement("span", { className: "blob", style: { width: 220, height: 220, background: "#ffb627", right: -70, bottom: -50, opacity: 0.3, animationDelay: "-6s" } }), /* @__PURE__ */ React.createElement("div", { className: "seg", role: "tablist" }, [["focus", "Focus"], ["short", "Short break"], ["long", "Long break"], ["free", "Stopwatch"]].map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, className: tm.mode === k ? "on" : "", disabled: running, onClick: () => timer.mode(k) }, l))), /* @__PURE__ */ React.createElement("div", { className: "timerRing" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 300 300" }, /* @__PURE__ */ React.createElement("circle", { cx: "150", cy: "150", r: R, fill: "none", stroke: "rgba(255,255,255,.12)", strokeWidth: "14" }), /* @__PURE__ */ React.createElement("circle", { cx: "150", cy: "150", r: R, fill: "none", stroke: brk ? "#3fd6a0" : "#ffb627", strokeWidth: "14", strokeLinecap: "round", strokeDasharray: C, strokeDashoffset: C * (1 - clamp(pct, 0, 100) / 100) })), /* @__PURE__ */ React.createElement("div", { className: "mid" }, /* @__PURE__ */ React.createElement("div", { className: "lbl" }, brk ? "Break \u2014 breathe, stretch, drink water" : tm.mode === "free" ? "Stopwatch" : `Focus \xB7 ${sub(subj).name}`), /* @__PURE__ */ React.createElement("div", { className: "clock", "aria-live": "off" }, clock), /* @__PURE__ */ React.createElement("div", { className: "lbl" }, running ? brk ? "Relax" : "Stay with it" : elapsed ? "Paused" : "Ready"))), /* @__PURE__ */ React.createElement("div", { className: "cycles", "aria-label": `${(tm.cycle || 0) % 4} of 4 focus sessions in this round` }, [0, 1, 2, 3].map((i) => /* @__PURE__ */ React.createElement("i", { key: i, className: i < (tm.cycle || 0) % 4 ? "on" : "" }))), task && /* @__PURE__ */ React.createElement("p", { className: "small", style: { margin: "0 0 12px", opacity: 0.9 } }, "Working on: ", /* @__PURE__ */ React.createElement("b", null, task.title)), /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "center" } }, running ? /* @__PURE__ */ React.createElement("button", { className: "btn sun", onClick: timer.pause }, /* @__PURE__ */ React.createElement(Icon, { n: "pause" }), "Pause") : /* @__PURE__ */ React.createElement("button", { className: "btn sun", onClick: timer.start }, /* @__PURE__ */ React.createElement(Icon, { n: "play" }), elapsed ? "Resume" : "Start"), elapsed > 0 && /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => timer.finish(false) }, /* @__PURE__ */ React.createElement(Icon, { n: "stop" }), tm.mode === "focus" || tm.mode === "free" ? "Stop & log" : "End break"), dur && /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => timer.finish(true), title: "Skip to the next phase" }, /* @__PURE__ */ React.createElement(Icon, { n: "skip" }), "Skip"), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => {
      setFull(!full);
      try {
        if (!full) document.documentElement.requestFullscreen?.().catch(() => {
        });
        else if (document.fullscreenElement) document.exitFullscreen();
      } catch (e) {
      }
    }, "aria-label": full ? "Exit full screen" : "Full screen" }, /* @__PURE__ */ React.createElement(Icon, { n: full ? "x" : "expand" }))), !full && /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginTop: 16, width: "100%", maxWidth: 460 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 180px" } }, /* @__PURE__ */ React.createElement(SubjSel, { subjects: data.subjects, value: subj, onChange: (v) => timer.set({ subj: v, task: "" }) })), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 180px" } }, /* @__PURE__ */ React.createElement("select", { value: tm.task || "", onChange: (e) => timer.set({ task: e.target.value }), "aria-label": "Task to focus on" }, /* @__PURE__ */ React.createElement("option", { value: "" }, "No specific task"), openTasks.map((x) => /* @__PURE__ */ React.createElement("option", { key: x.id, value: x.id }, x.title)))))), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Week of ", fmtD(w0, { day: "numeric", month: "short" })), /* @__PURE__ */ React.createElement("div", { className: "row", style: { gap: 6 } }, /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => setWk(wk - 1), "aria-label": "Previous week" }, /* @__PURE__ */ React.createElement(Icon, { n: "left" })), wk !== 0 && /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => setWk(0) }, "This week"), /* @__PURE__ */ React.createElement("button", { className: "btn sm", disabled: wk >= 0, onClick: () => setWk(wk + 1), "aria-label": "Next week" }, /* @__PURE__ */ React.createElement(Icon, { n: "right" })))), /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginBottom: 16, gap: 22 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "disp", style: { fontSize: 28 } }, fmtH(total)), /* @__PURE__ */ React.createElement("div", { className: "tiny muted b" }, "of ", S.goal, "h goal")), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "meter" }, /* @__PURE__ */ React.createElement("i", { style: { width: Math.min(100, total / 60 / (S.goal || 1) * 100) + "%", background: total / 60 >= S.goal ? "var(--ok)" : "var(--pri)" } })))), /* @__PURE__ */ React.createElement("div", { className: "bars", style: { position: "relative" } }, days.map((x) => /* @__PURE__ */ React.createElement("div", { key: x.ds, className: x.ds === t ? "today" : "" }, /* @__PURE__ */ React.createElement("b", null, x.m ? fmtH(x.m) : ""), /* @__PURE__ */ React.createElement("i", { style: { height: x.m / max * 100 + "%" }, title: `${fmtD(x.ds)}: ${fmtH(x.m)}` }), DAYS[x.d])), goalDay > 0 && goalDay < max && /* @__PURE__ */ React.createElement("span", { style: { position: "absolute", left: 0, right: 0, bottom: `calc(${goalDay / max * 100}% * (200 - 44) / 200 + 22px)`, borderTop: "2px dashed var(--coral)", opacity: 0.6, pointerEvents: "none" }, title: "Daily target" })), /* @__PURE__ */ React.createElement("p", { className: "tiny muted", style: { margin: "10px 0 0" } }, "Dashed line: daily pace needed for your weekly goal (", fmtH(goalDay), ")."))), /* @__PURE__ */ React.createElement("div", { className: "grid g3" }, /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "By module"), /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, "this week")), bySub.length ? bySub.map(({ s, m }) => /* @__PURE__ */ React.createElement("div", { key: s.id, className: "hrow" }, /* @__PURE__ */ React.createElement("span", { className: "ellip" }, s.name), /* @__PURE__ */ React.createElement("span", { className: "tr" }, /* @__PURE__ */ React.createElement("i", { style: { width: m / bMax * 100 + "%", background: s.color } })), /* @__PURE__ */ React.createElement("span", null, fmtH(m)))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No study logged this week yet.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Consistency"), /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, streak, "-day streak")), /* @__PURE__ */ React.createElement(Heatmap, { sessions: data.sessions, weeks: 20, start: S.weekStart })), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Recent sessions")), recent.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, recent.map((x) => {
      const s = sub(x.subj);
      return /* @__PURE__ */ React.createElement("li", { key: x.id, className: "item clickable", onClick: () => open("session", x) }, /* @__PURE__ */ React.createElement("span", { className: "dot", style: { background: s.color } }), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b small" }, s.name), /* @__PURE__ */ React.createElement("div", { className: "muted tiny" }, fmtD(x.date))), /* @__PURE__ */ React.createElement("b", { className: "small", style: { whiteSpace: "nowrap" } }, fmtH(x.minutes)));
    })) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "Your sessions will show here."))));
  }
  function Grades(ctx) {
    const { data, open, go } = ctx;
    const S = data.settings, sc = S.scale, pass = sc / 2;
    const sems = [...new Set(data.subjects.map((m) => m.semester || "\u2014"))].sort((a, b) => a.localeCompare(b, void 0, { numeric: true }));
    const [sem, setSem] = useState(() => sems.includes(S.semester) ? S.semester : sems[0]);
    const [cs, setCs] = useState(null);
    const [target, setTarget] = useState(String(pass));
    const [sim, setSim] = useState(null);
    const R = semAvg(data, sem);
    const rows = R.mods.map((m) => ({ m, ...modAvg(data, m), g: data.grades.filter((x) => x.subj === m.id).sort((a, b) => (a.kind === "exam") - (b.kind === "exam")) }));
    const cur = rows.find((r) => r.m.id === cs) || rows.find((r) => r.E == null && r.e > 0) || rows[0];
    const mention = (v) => {
      if (v == null) return "";
      const q = v / sc;
      return q >= 0.8 ? "Excellent" : q >= 0.7 ? "Very good" : q >= 0.6 ? "Good" : q >= 0.5 ? "Pass" : "Below pass";
    };
    let calc = null;
    if (cur) {
      const { E, C, e } = cur;
      const tg = Number(target);
      if (e === 0) calc = ["var(--mute)", "No final exam", `${cur.m.name} is graded only by continuous assessment. Current: ${fmtG(C)}.`];
      else if (E != null) calc = ["var(--ok)", "Exam already graded", `Module average: ${fmtG(cur.avg)} /${sc} \u2014 ${mention(cur.avg).toLowerCase()}.`];
      else {
        const need = C == null ? tg : (tg - (1 - e) * C) / e;
        calc = need <= 0 ? ["var(--ok)", "Already secured", `Even 0 on the final keeps ${cur.m.name} at ${fmtG(tg)} or above.`] : need > sc ? ["var(--coral)", `${fmtG(need)} /${sc}`, `Out of reach. The best possible module average is ${fmtG(e * sc + (1 - e) * (C ?? sc))}.`] : ["var(--pri)", `${fmtG(Math.ceil(need * 4) / 4)} /${sc}`, `needed on the final exam (${Math.round(e * 100)}% of the module) to finish at ${fmtG(tg)}${C == null ? ". No continuous-assessment grades yet, so this assumes the same mark there." : `, given your CC average of ${fmtG(C)}.`}`];
      }
    }
    const simV = sim ?? (cur?.E ?? pass);
    const simMod = cur ? cur.e === 0 ? cur.C : cur.C == null ? simV : cur.e * simV + (1 - cur.e) * cur.C : null;
    const simSem = (() => {
      if (!cur) return null;
      let s = 0, w = 0;
      rows.forEach((r) => {
        const a = r.m.id === cur.m.id ? simMod : r.avg;
        if (a != null) {
          s += a * (Number(r.m.coef) || 1);
          w += Number(r.m.coef) || 1;
        }
      });
      return w ? s / w : null;
    })();
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Grades"), /* @__PURE__ */ React.createElement("p", null, "Out of ", sc, " \xB7 each module mixes its final exam and continuous assessment (TD/TP) with its own split \xB7 the semester average is weighted by coefficient")), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => open("grade", null, { subj: cur?.m.id }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Add grade")), /* @__PURE__ */ React.createElement("div", { className: "chips", style: { marginBottom: 16 } }, sems.map((s) => /* @__PURE__ */ React.createElement("button", { key: s, className: "chip" + (sem === s ? " on" : ""), onClick: () => {
      setSem(s);
      setCs(null);
      setSim(null);
    } }, s, s === S.semester ? " \xB7 current" : ""))), !rows.length ? /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No modules in this semester. ", /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => go("modules") }, "Add modules")) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "grid g2", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "avgBig" }, /* @__PURE__ */ React.createElement(Ring, { pct: R.avg != null ? R.avg / sc * 100 : 0, size: 130, stroke: 14, color: R.avg != null && R.avg < pass ? "var(--coral)" : "var(--pri)" }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 16 } }, R.avg != null ? Math.round(R.avg / sc * 100) + "%" : "\u2014")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "muted b small" }, sem, " average"), /* @__PURE__ */ React.createElement("div", { className: "num" }, fmtG(R.avg), /* @__PURE__ */ React.createElement("span", { className: "muted", style: { fontSize: 22 } }, "/", sc)), /* @__PURE__ */ React.createElement("div", { className: "b", style: { color: R.avg != null && R.avg < pass ? "var(--coral)" : "var(--ok)" } }, mention(R.avg)), /* @__PURE__ */ React.createElement("div", { className: "small", style: { marginTop: 4 } }, /* @__PURE__ */ React.createElement("b", null, R.credits), " / ", R.total, " credits", R.comp && R.passed < R.mods.length ? " \u2014 validated by compensation" : ""), /* @__PURE__ */ React.createElement("div", { className: "tiny muted" }, R.passed, " of ", R.graded, " graded modules at or above ", pass, R.graded < R.mods.length ? ` \xB7 ${R.mods.length - R.graded} not graded yet` : ""))), /* @__PURE__ */ React.createElement("hr", { className: "sep" }), /* @__PURE__ */ React.createElement("div", { className: "gbars" }, rows.map(({ m, avg, prov }) => /* @__PURE__ */ React.createElement("div", { key: m.id, className: "gbar clickable", onClick: () => {
      setCs(m.id);
      setSim(null);
    }, title: prov ? "Provisional \u2014 not all parts graded yet" : "" }, /* @__PURE__ */ React.createElement("span", { className: "ellip" }, m.code || m.name, " ", /* @__PURE__ */ React.createElement("span", { className: "muted tiny" }, "\xD7", m.coef)), /* @__PURE__ */ React.createElement("span", { className: "tr" }, /* @__PURE__ */ React.createElement("i", { style: { width: (avg != null ? avg / sc * 100 : 0) + "%", background: avg != null && avg < pass ? "var(--coral)" : m.color, opacity: prov ? 0.6 : 1 } }), /* @__PURE__ */ React.createElement("span", { className: "pass", style: { left: "50%" } })), /* @__PURE__ */ React.createElement("span", null, fmtG(avg), prov ? "*" : "")))), /* @__PURE__ */ React.createElement("p", { className: "tiny muted", style: { margin: "10px 0 0" } }, "Line = pass mark (", pass, "). * = provisional, a part is still missing. Click a module to plan its exam.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Plan your final exam")), /* @__PURE__ */ React.createElement("div", { className: "fields" }, /* @__PURE__ */ React.createElement("label", { className: "f" }, "Module", /* @__PURE__ */ React.createElement("select", { value: cur?.m.id, onChange: (e) => {
      setCs(e.target.value);
      setSim(null);
    } }, rows.map((r) => /* @__PURE__ */ React.createElement("option", { key: r.m.id, value: r.m.id }, r.m.code ? r.m.code + " \u2014 " : "", r.m.name)))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Target module average", /* @__PURE__ */ React.createElement("input", { type: "number", step: "0.5", min: "0", max: sc, value: target, onChange: (e) => setTarget(e.target.value) }))), calc && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, padding: 18, borderRadius: 16, background: "var(--soft)" } }, /* @__PURE__ */ React.createElement("div", { className: "need", style: { color: calc[0] } }, calc[1]), /* @__PURE__ */ React.createElement("div", { className: "small muted" }, calc[2])), cur && cur.e > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16 } }, /* @__PURE__ */ React.createElement("label", { className: "f" }, `What if I get ${fmtG(simV)} /${sc} on the final exam?`, /* @__PURE__ */ React.createElement("input", { type: "range", min: "0", max: sc, step: sc > 20 ? 1 : 0.25, value: simV, onChange: (e) => setSim(Number(e.target.value)) })), /* @__PURE__ */ React.createElement("div", { className: "row", style: { gap: 10, marginTop: 6 } }, /* @__PURE__ */ React.createElement("span", { className: "tag" }, "Module \u2192 ", /* @__PURE__ */ React.createElement("b", { style: { color: simMod != null && simMod < pass ? "var(--coral)" : "inherit" } }, fmtG(simMod))), /* @__PURE__ */ React.createElement("span", { className: "tag" }, sem, " average \u2192 ", /* @__PURE__ */ React.createElement("b", { style: { color: simSem != null && simSem < pass ? "var(--coral)" : "inherit" } }, fmtG(simSem))))))), /* @__PURE__ */ React.createElement("div", { className: "grid g3" }, rows.map(({ m, avg, E, C, e, prov, g }) => /* @__PURE__ */ React.createElement("section", { key: m.id, className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("div", { className: "row nowrap clickable", style: { gap: 10, padding: "2px 4px", margin: "-2px -4px", flex: "1 1 0" }, onClick: () => go("module-" + m.id) }, /* @__PURE__ */ React.createElement("span", { className: "dot", style: { background: m.color, width: 12, height: 12 } }), /* @__PURE__ */ React.createElement("h3", { className: "ellip" }, m.name)), /* @__PURE__ */ React.createElement("span", { className: "disp", style: { fontSize: 18, color: avg != null && avg < pass ? "var(--coral)" : "inherit" } }, fmtG(avg), prov ? "*" : "")), /* @__PURE__ */ React.createElement("div", { className: "tiny muted b", style: { marginTop: -6, marginBottom: 8 } }, "CC ", fmtG(C), " (", Math.round((1 - e) * 100), "%) \xB7 exam ", fmtG(E), " (", Math.round(e * 100), "%) \xB7 coef ", m.coef, " \xB7 ", m.credits, " cr"), g.length ? /* @__PURE__ */ React.createElement("table", { className: "g" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Assessment"), /* @__PURE__ */ React.createElement("th", null, "Part"), /* @__PURE__ */ React.createElement("th", { className: "n" }, "Score"), /* @__PURE__ */ React.createElement("th", { className: "n" }, "W"))), /* @__PURE__ */ React.createElement("tbody", null, g.map((x) => /* @__PURE__ */ React.createElement("tr", { key: x.id, className: "clickable", onClick: () => open("grade", x) }, /* @__PURE__ */ React.createElement("td", null, x.name), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: "kind" + (x.kind === "exam" ? " exam" : "") }, x.kind === "exam" ? "Exam" : "CC")), /* @__PURE__ */ React.createElement("td", { className: "n b" }, x.score, "/", x.max), /* @__PURE__ */ React.createElement("td", { className: "n" }, "\xD7", x.weight))))) : /* @__PURE__ */ React.createElement("div", { className: "empty", style: { padding: 14 } }, "No grades yet"), /* @__PURE__ */ React.createElement("button", { className: "link", style: { marginTop: 8 }, onClick: () => open("grade", null, { subj: m.id }) }, "+ Add grade"))))));
  }
  const numSort = (a, b) => String(a).localeCompare(String(b), void 0, { numeric: true });
  function Modules(ctx) {
    const { data, open, go, commit, say, askDelete } = ctx;
    const S = data.settings, t = today(), w0 = ws(t, S.weekStart);
    const active = data.subjects.filter((m) => !m.archived);
    const sems = [...new Set(active.map((m) => m.semester || "\u2014"))].sort(numSort);
    const allSems = [...SEMS, ...[.../* @__PURE__ */ new Set([...data.subjects.map((m) => m.semester), S.semester])].filter((s) => s && !SEMS.includes(s)).sort(numSort)];
    const [f, setF] = useState(() => S.semester);
    const [sel, setSel] = useState(null);
    const [custom, setCustom] = useState(false);
    const [cv, setCv] = useState("");
    const [showS, setShowS] = useState(() => data.subjects.length < 3);
    const list = data.subjects.filter((m) => f === "archived" ? m.archived : !m.archived && (f === "all" || m.semester === f));
    const cur = active.filter((m) => m.semester === S.semester);
    const credits = cur.reduce((a, m) => a + (Number(m.credits) || 0), 0), coefs = cur.reduce((a, m) => a + (Number(m.coef) || 0), 0);
    const have = new Set(data.subjects.map((m) => m.name.toLowerCase()));
    const sugg = CS_TEMPLATES.filter((x) => !have.has(x[0].toLowerCase()));
    const idx = allSems.indexOf(S.semester);
    const setSem = (s) => {
      s = String(s || "").trim();
      if (!s) return;
      commit((d) => ({ ...d, settings: { ...d.settings, semester: s } }));
      setF(s);
      setSel(null);
      setCustom(false);
    };
    const addT = (x) => {
      commit((d) => ({ ...d, subjects: [...d.subjects, newModule(x[0], d)] }));
      say(`${x[0]} added to ${S.semester}`);
    };
    const toggle = (id) => setSel((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
    const ids = sel ? [...sel] : [];
    const moveTo = (s) => {
      if (!s || !ids.length) return;
      const set = new Set(ids);
      commit((d) => ({ ...d, subjects: d.subjects.map((m) => set.has(m.id) ? { ...m, semester: s } : m) }), `${ids.length} module${ids.length > 1 ? "s" : ""} moved to ${s}`);
      setSel(/* @__PURE__ */ new Set());
    };
    const archive = (v) => {
      const set = new Set(ids);
      commit((d) => ({ ...d, subjects: d.subjects.map((m) => set.has(m.id) ? { ...m, archived: v } : m) }), `${ids.length} module${ids.length > 1 ? "s" : ""} ${v ? "archived" : "restored"}`);
      setSel(/* @__PURE__ */ new Set());
    };
    const others = sems.filter((s) => s !== f);
    const cnt = (s) => active.filter((m) => m.semester === s).length;
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Modules"), /* @__PURE__ */ React.createElement("p", null, S.program ? S.program + " \xB7 " : "", S.semester, ": ", cur.length, " module", cur.length === 1 ? "" : "s", " \xB7 ", credits, " credits \xB7 total coefficient ", coefs)), /* @__PURE__ */ React.createElement("div", { className: "semBox", role: "group", "aria-label": "Current semester" }, /* @__PURE__ */ React.createElement("span", null, "Current semester"), /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { gap: 4 } }, /* @__PURE__ */ React.createElement("button", { className: "iconbtn", disabled: idx <= 0, onClick: () => setSem(allSems[idx - 1]), "aria-label": "Previous semester" }, /* @__PURE__ */ React.createElement(Icon, { n: "left" })), custom ? /* @__PURE__ */ React.createElement("form", { className: "row nowrap", style: { gap: 4 }, onSubmit: (e) => {
      e.preventDefault();
      setSem(cv);
    } }, /* @__PURE__ */ React.createElement(
      "input",
      {
        autoFocus: true,
        value: cv,
        onChange: (e) => setCv(e.target.value),
        placeholder: "e.g. S5, M1 S1, Spring 2027",
        "aria-label": "Semester name",
        style: { width: 170 },
        onKeyDown: (e) => {
          if (e.key === "Escape") setCustom(false);
        }
      }
    ), /* @__PURE__ */ React.createElement("button", { className: "btn sm pri" }, "Set")) : /* @__PURE__ */ React.createElement("select", { value: S.semester, onChange: (e) => e.target.value === "__c" ? (setCustom(true), setCv("")) : setSem(e.target.value), "aria-label": "Choose current semester" }, allSems.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s, cnt(s) ? ` \u2014 ${cnt(s)} module${cnt(s) > 1 ? "s" : ""}` : "")), /* @__PURE__ */ React.createElement("option", { value: "__c" }, "Other name\u2026")), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", disabled: idx < 0 || idx >= allSems.length - 1, onClick: () => setSem(allSems[idx + 1]), "aria-label": "Next semester" }, /* @__PURE__ */ React.createElement(Icon, { n: "right" }))))), /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "space-between", marginBottom: 16 } }, /* @__PURE__ */ React.createElement("div", { className: "chips" }, [.../* @__PURE__ */ new Set([S.semester, ...sems])].sort(numSort).map((s) => /* @__PURE__ */ React.createElement("button", { key: s, className: "chip" + (f === s ? " on" : ""), onClick: () => {
      setF(s);
      setSel(sel && /* @__PURE__ */ new Set());
    } }, s, s === S.semester ? " \xB7 current" : "")), /* @__PURE__ */ React.createElement("button", { className: "chip" + (f === "all" ? " on" : ""), onClick: () => {
      setF("all");
      setSel(sel && /* @__PURE__ */ new Set());
    } }, "All active"), data.subjects.some((m) => m.archived) && /* @__PURE__ */ React.createElement("button", { className: "chip" + (f === "archived" ? " on" : ""), onClick: () => {
      setF("archived");
      setSel(sel && /* @__PURE__ */ new Set());
    } }, "Archived (", data.subjects.filter((m) => m.archived).length, ")")), /* @__PURE__ */ React.createElement("div", { className: "row" }, list.length > 0 && /* @__PURE__ */ React.createElement("button", { className: "btn" + (sel ? " dark" : ""), onClick: () => setSel(sel ? null : /* @__PURE__ */ new Set()), "aria-pressed": !!sel }, /* @__PURE__ */ React.createElement(Icon, { n: "check" }), sel ? "Done selecting" : "Select"), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => setShowS(!showS), "aria-expanded": showS }, /* @__PURE__ */ React.createElement(Icon, { n: "sparkle" }), "CS ideas"), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => open("module", null, { semester: f !== "all" && f !== "archived" ? f : S.semester }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Add module"))), showS && /* @__PURE__ */ React.createElement("section", { className: "card fade", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Quick add a common CS module"), /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, "Goes into ", S.semester, " with a typical coefficient and credits \u2014 edit anything after")), /* @__PURE__ */ React.createElement("div", { className: "row", style: { gap: 8 } }, sugg.map((x) => /* @__PURE__ */ React.createElement("button", { key: x[0], className: "chip", onClick: () => addT(x) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus", width: "14", height: "14" }), x[0])), /* @__PURE__ */ React.createElement("button", { className: "chip", style: { borderStyle: "dashed" }, onClick: () => open("module") }, "Something else\u2026"))), sel && /* @__PURE__ */ React.createElement("div", { className: "selBar fade", role: "toolbar", "aria-label": "Selected modules" }, /* @__PURE__ */ React.createElement("b", null, sel.size, " selected"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => setSel(sel.size === list.length ? /* @__PURE__ */ new Set() : new Set(list.map((m) => m.id))) }, sel.size === list.length ? "Clear" : "Select all " + list.length), /* @__PURE__ */ React.createElement("span", { className: "grow" }), /* @__PURE__ */ React.createElement("select", { value: "", disabled: !sel.size, onChange: (e) => moveTo(e.target.value), "aria-label": "Move selected to semester", style: { width: "auto", minWidth: 190 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Move to semester\u2026"), allSems.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s }, s))), /* @__PURE__ */ React.createElement("button", { className: "btn", disabled: !sel.size, onClick: () => archive(f !== "archived") }, f === "archived" ? "Restore" : "Archive"), /* @__PURE__ */ React.createElement("button", { className: "btn danger solid", disabled: !sel.size, onClick: () => askDelete(ids, () => setSel(/* @__PURE__ */ new Set())) }, /* @__PURE__ */ React.createElement(Icon, { n: "trash" }), "Delete")), list.length ? /* @__PURE__ */ React.createElement("div", { className: "modGrid" }, list.map((m) => {
      const a = modAvg(data, m), wm = sumMin(data.sessions.filter((x) => x.subj === m.id && diff(x.date, w0) >= 0 && diff(x.date, w0) < 7)), op = data.tasks.filter((x) => x.subj === m.id && x.status !== "done").length, ex = data.exams.filter((x) => x.subj === m.id && diff(x.date, t) >= 0).sort((p, q) => p.date.localeCompare(q.date))[0], nc = data.classes.filter((c) => c.subj === m.id).length, pass = S.scale / 2, picked = sel && sel.has(m.id);
      const act = () => sel ? toggle(m.id) : go("module-" + m.id);
      return /* @__PURE__ */ React.createElement("div", { key: m.id, role: sel ? "checkbox" : "link", "aria-checked": sel ? !!picked : void 0, tabIndex: "0", className: "modCard" + (picked ? " picked" : "") + (sel ? " selecting" : ""), style: { "--c": m.color }, onClick: act, onKeyDown: (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          act();
        }
      } }, /* @__PURE__ */ React.createElement("div", { className: "band" }, /* @__PURE__ */ React.createElement("span", { className: "code" }, m.code || codeOf(m.name)), /* @__PURE__ */ React.createElement("span", { className: "row nowrap", style: { gap: 6, position: "relative", zIndex: 1 } }, /* @__PURE__ */ React.createElement("span", { className: "sem" }, m.archived ? "Archived \xB7 " : "", m.semester), sel ? /* @__PURE__ */ React.createElement("span", { className: "pick" + (picked ? " on" : ""), "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement("button", { className: "del", onClick: (e) => {
        e.stopPropagation();
        askDelete([m.id]);
      }, "aria-label": "Delete " + m.name, title: "Delete module" }, /* @__PURE__ */ React.createElement(Icon, { n: "trash" })))), /* @__PURE__ */ React.createElement("div", { className: "body" }, /* @__PURE__ */ React.createElement("h3", null, m.name), /* @__PURE__ */ React.createElement("div", { className: "muted small ellip" }, m.teacher || "No teacher set", " \xB7 ", nc, " class", nc === 1 ? "" : "es", " a week"), /* @__PURE__ */ React.createElement("div", { className: "mstats" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", { style: a.avg != null && a.avg < pass ? { color: "var(--coral)" } : null }, fmtG(a.avg)), /* @__PURE__ */ React.createElement("span", null, "average")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, fmtH(wm)), /* @__PURE__ */ React.createElement("span", null, "this week")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, op), /* @__PURE__ */ React.createElement("span", null, "open tasks")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, ex ? diff(ex.date, t) + "d" : "\u2014"), /* @__PURE__ */ React.createElement("span", null, "next exam"))), /* @__PURE__ */ React.createElement("div", { className: "tiny muted b" }, "Coef ", m.coef, " \xB7 ", m.credits, " credits \xB7 exam ", m.examW, "% / CC ", 100 - m.examW, "%")));
    }), f !== "archived" && !sel && /* @__PURE__ */ React.createElement("button", { className: "modCard add", onClick: () => open("module", null, { semester: f !== "all" ? f : S.semester }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus", width: "30", height: "30" }), /* @__PURE__ */ React.createElement("b", null, "Add a module"), /* @__PURE__ */ React.createElement("span", { className: "tiny" }, "Any course you take \u2014 name, code, semester, grading"))) : f === "archived" ? /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No archived modules.") : /* @__PURE__ */ React.createElement("section", { className: "card emptyMods" }, /* @__PURE__ */ React.createElement(Icon, { n: "modules", width: "40", height: "40", style: { color: "var(--pri)" } }), /* @__PURE__ */ React.createElement("h2", null, "No modules in ", f === "all" ? "any semester" : f, " yet"), /* @__PURE__ */ React.createElement("p", { className: "muted", style: { margin: 0 } }, "Add the courses you're taking this semester. You can always rename, delete or move them later."), /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "center" } }, /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => open("module", null, { semester: f !== "all" ? f : S.semester }) }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }), "Add module"), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => setShowS(true) }, /* @__PURE__ */ React.createElement(Icon, { n: "sparkle" }), "Pick from CS ideas")), f !== "all" && others.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("hr", { className: "sep", style: { width: "100%" } }), /* @__PURE__ */ React.createElement("div", { className: "tiny muted b" }, "Starting a new semester?"), /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "center" } }, others.map((s) => /* @__PURE__ */ React.createElement(React.Fragment, { key: s }, /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => {
      commit((d) => ({ ...d, subjects: d.subjects.map((m) => !m.archived && m.semester === s ? { ...m, archived: true } : m) }), `${cnt(s)} ${s} modules archived`);
    } }, "Archive ", cnt(s), " ", s, " module", cnt(s) > 1 ? "s" : ""), /* @__PURE__ */ React.createElement("button", { className: "btn sm ghost", onClick: () => {
      commit((d) => ({ ...d, subjects: d.subjects.map((m) => !m.archived && m.semester === s ? { ...m, semester: f } : m) }), `${cnt(s)} modules moved to ${f}`);
    } }, "Move them to ", f)))))));
  }
  function ModuleDetail(ctx) {
    const { data, open, go, commit, put, timer, id, askDelete } = ctx;
    const t = today(), S = data.settings, sc = S.scale;
    const [txt, setTxt] = useState("");
    const [lt, setLt] = useState("");
    const [lu, setLu] = useState("");
    const m = data.subjects.find((s) => s.id === id);
    if (!m) return /* @__PURE__ */ React.createElement("div", { className: "empty" }, "This module no longer exists. ", /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => go("modules") }, "Back to modules"));
    const w0 = ws(t, S.weekStart), ord = order(S.weekStart);
    const cls = data.classes.filter((c) => c.subj === id).sort((a, b) => ord.indexOf(a.day) - ord.indexOf(b.day) || mins(a.start) - mins(b.start));
    const tasks = data.tasks.filter((x) => x.subj === id).sort((a, b) => (a.status === "done") - (b.status === "done") || a.due.localeCompare(b.due));
    const openT = tasks.filter((x) => x.status !== "done");
    const exams = data.exams.filter((x) => x.subj === id).sort((a, b) => a.date.localeCompare(b.date));
    const up = exams.filter((x) => diff(x.date, t) >= 0);
    const notes = data.notes.filter((n) => n.subj === id).sort((a, b) => b.pinned - a.pinned || b.updated - a.updated);
    const cards = data.cards.filter((c) => c.subj === id), due = cards.filter((c) => diff(c.due, t) <= 0).length, mast = cards.length ? Math.round(cards.filter((c) => c.box >= 4).length / cards.length * 100) : 0;
    const grades = data.grades.filter((g) => g.subj === id).sort((a, b) => (a.kind === "exam") - (b.kind === "exam"));
    const A = modAvg(data, m);
    const ses = data.sessions.filter((s) => s.subj === id), wk = sumMin(ses.filter((s) => diff(s.date, w0) >= 0 && diff(s.date, w0) < 7)), all = sumMin(ses);
    const p = parseQuick(txt, data.subjects);
    const addTask = (e) => {
      e.preventDefault();
      if (!p.title) return;
      put("tasks", { title: p.title, subj: id, due: p.due || addDays(t, 1), priority: p.priority || "med", status: "todo", subtasks: [], notes: "" });
      setTxt("");
    };
    const addLink = (e) => {
      e.preventDefault();
      let u = lu.trim();
      if (!u) return;
      if (!/^https?:\/\//i.test(u)) u = "https://" + u;
      put("subjects", { ...m, links: [...m.links || [], { id: uid(), t: lt.trim() || u.replace(/^https?:\/\//i, ""), u }] });
      setLt("");
      setLu("");
    };
    const rmLink = (lid) => put("subjects", { ...m, links: (m.links || []).filter((l) => l.id !== lid) });
    const openNote = (nid) => {
      try {
        sessionStorage.setItem("ssh-note", nid);
      } catch (e) {
      }
      go("notes");
    };
    const newNote = () => {
      const n = { id: uid(), title: "", body: "", subj: id, pinned: false, updated: Date.now() };
      commit((d) => ({ ...d, notes: [n, ...d.notes] }));
      openNote(n.id);
    };
    const review = () => {
      try {
        sessionStorage.setItem("ssh-study", "mod:" + id);
      } catch (e) {
      }
      go("flashcards");
    };
    const pass = sc / 2;
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => go("modules"), style: { display: "inline-flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement(Icon, { n: "back", width: "16", height: "16" }), "All modules"), /* @__PURE__ */ React.createElement("section", { className: "card mhero", style: { "--c": m.color, margin: "10px 0 18px" } }, /* @__PURE__ */ React.createElement("div", { className: "row", style: { justifyContent: "space-between", alignItems: "flex-start", gap: 18 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 320px" } }, /* @__PURE__ */ React.createElement("div", { className: "row", style: { gap: 8 } }, /* @__PURE__ */ React.createElement("span", { className: "pill" }, m.code || codeOf(m.name)), /* @__PURE__ */ React.createElement("span", { className: "pill" }, m.semester), m.archived && /* @__PURE__ */ React.createElement("span", { className: "pill" }, "Archived")), /* @__PURE__ */ React.createElement("h1", { style: { marginTop: 14 } }, m.name), /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0", opacity: 0.92 } }, m.teacher || "No teacher set", m.email ? /* @__PURE__ */ React.createElement(React.Fragment, null, " \xB7 ", /* @__PURE__ */ React.createElement("a", { href: "mailto:" + m.email, style: { color: "#fff" } }, m.email)) : null), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", opacity: 0.85, fontSize: 14 } }, "Coefficient ", m.coef, " \xB7 ", m.credits, " credits \xB7 final exam ", m.examW, "% + continuous assessment ", 100 - m.examW, "%")), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn light", onClick: () => {
      timer.set({ subj: id, task: "" });
      go("focus");
    } }, /* @__PURE__ */ React.createElement(Icon, { n: "play" }), "Study now"), /* @__PURE__ */ React.createElement("button", { className: "btn light", onClick: () => open("module", m) }, /* @__PURE__ */ React.createElement(Icon, { n: "edit" }), "Edit module"), /* @__PURE__ */ React.createElement("button", { className: "btn light", onClick: () => askDelete([id]), "aria-label": "Delete module", title: "Delete module" }, /* @__PURE__ */ React.createElement(Icon, { n: "trash" }))))), /* @__PURE__ */ React.createElement("div", { className: "grid g4", style: { marginBottom: 18 } }, /* @__PURE__ */ React.createElement("div", { className: "card stat" }, /* @__PURE__ */ React.createElement(Ring, { pct: A.avg != null ? A.avg / sc * 100 : 0, color: A.avg != null && A.avg < pass ? "var(--coral)" : m.color }, /* @__PURE__ */ React.createElement("span", null, A.avg != null ? Math.round(A.avg / sc * 100) + "%" : "\u2014")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Average", A.prov ? " (so far)" : ""), /* @__PURE__ */ React.createElement("div", { className: "v" }, fmtG(A.avg), /* @__PURE__ */ React.createElement("span", { className: "muted", style: { fontSize: 14 } }, "/", sc)), /* @__PURE__ */ React.createElement("div", { className: "s" }, "CC ", fmtG(A.C), " \xB7 exam ", fmtG(A.E)))), /* @__PURE__ */ React.createElement("div", { className: "card stat" }, /* @__PURE__ */ React.createElement(Ring, { pct: Math.min(100, wk / 60 / ((Number(S.goal) || 1) * (Number(m.coef) || 1) / Math.max(1, data.subjects.filter((x) => !x.archived && x.semester === m.semester).reduce((a, x) => a + (Number(x.coef) || 1), 0))) * 100), color: m.color }, /* @__PURE__ */ React.createElement(Icon, { n: "focus", width: "20", height: "20" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Studied this week"), /* @__PURE__ */ React.createElement("div", { className: "v" }, fmtH(wk)), /* @__PURE__ */ React.createElement("div", { className: "s" }, fmtH(all), " in total"))), /* @__PURE__ */ React.createElement("div", { className: "card stat" }, /* @__PURE__ */ React.createElement(Ring, { pct: tasks.length ? (tasks.length - openT.length) / tasks.length * 100 : 0, color: "var(--ok)" }, /* @__PURE__ */ React.createElement(Icon, { n: "check", width: "20", height: "20" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Open tasks"), /* @__PURE__ */ React.createElement("div", { className: "v" }, openT.length), /* @__PURE__ */ React.createElement("div", { className: "s" }, tasks.length - openT.length, " done"))), /* @__PURE__ */ React.createElement("div", { className: "card stat" }, /* @__PURE__ */ React.createElement("div", { className: "cd", style: { background: up[0] ? m.color : "var(--soft2)" } }, /* @__PURE__ */ React.createElement("b", null, up[0] ? diff(up[0].date, t) : "\u2014"), /* @__PURE__ */ React.createElement("span", null, up[0] ? "days" : "")), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "k" }, "Next exam"), /* @__PURE__ */ React.createElement("div", { className: "v", style: { fontSize: 16, whiteSpace: "normal" } }, up[0] ? up[0].title : "None planned"), /* @__PURE__ */ React.createElement("div", { className: "s" }, up[0] ? `${fmtD(up[0].date)} \xB7 ${readiness(up[0])}% ready` : "")))), /* @__PURE__ */ React.createElement("div", { className: "grid g2" }, /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Tasks"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => open("task", null, { subj: id }) }, "+ Detailed task")), /* @__PURE__ */ React.createElement("form", { className: "row nowrap", style: { marginBottom: 8 }, onSubmit: addTask }, /* @__PURE__ */ React.createElement("input", { value: txt, onChange: (e) => setTxt(e.target.value), placeholder: "e.g. TP4 report friday !high", "aria-label": "Add a task to " + m.name }), /* @__PURE__ */ React.createElement("button", { className: "btn pri", "aria-label": "Add task" }, /* @__PURE__ */ React.createElement(Icon, { n: "plus" }))), txt.trim() && /* @__PURE__ */ React.createElement("div", { className: "parse", style: { marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { className: "tag" }, p.title || "\u2026"), /* @__PURE__ */ React.createElement("span", { className: "tag" }, relDue(p.due || addDays(t, 1))[0]), /* @__PURE__ */ React.createElement("span", { className: "tag pr-" + (p.priority || "med") }, PRI[p.priority || "med"])), tasks.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, tasks.slice(0, 8).map((x) => /* @__PURE__ */ React.createElement(TaskRow, { key: x.id, t: x, ctx }))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No tasks for this module.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Weekly schedule"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => open("class", null, { subj: id }) }, "+ Add class")), cls.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, cls.map((c) => /* @__PURE__ */ React.createElement("li", { key: c.id, className: "item clickable", onClick: () => open("class", c) }, /* @__PURE__ */ React.createElement("div", { className: "b small", style: { width: 44 } }, DAYS[c.day]), /* @__PURE__ */ React.createElement("div", { className: "b small", style: { width: 104, whiteSpace: "nowrap" } }, c.start, "\u2013", c.end), /* @__PURE__ */ React.createElement("span", { className: "kind" }, KIND_S[c.kind] || c.kind), /* @__PURE__ */ React.createElement("span", { className: "grow muted small ellip" }, c.room)))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No classes yet. Add the lecture, TD and TP slots.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Exams"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => open("exam", null, { subj: id }) }, "+ Add exam")), exams.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, exams.map((x) => {
      const n = diff(x.date, t), r = readiness(x);
      return /* @__PURE__ */ React.createElement("li", { key: x.id, className: "item clickable", onClick: () => open("exam", x), style: n < 0 ? { opacity: 0.55 } : null }, /* @__PURE__ */ React.createElement("div", { className: "cd", style: { background: n < 0 ? "var(--mute)" : m.color, width: 50, height: 50, borderRadius: 13 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 17 } }, n < 0 ? "\u2713" : n), /* @__PURE__ */ React.createElement("span", null, n < 0 ? "past" : "days")), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b ellip" }, x.title), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, fmtD(x.date), " \xB7 ", x.time, x.place ? ` \xB7 ${x.place}` : ""), x.topics.length > 0 && n >= 0 && /* @__PURE__ */ React.createElement("div", { className: "meter", style: { marginTop: 6, height: 5 } }, /* @__PURE__ */ React.createElement("i", { style: { width: r + "%", background: m.color } }))), x.topics.length > 0 && n >= 0 && /* @__PURE__ */ React.createElement("span", { className: "tiny b muted" }, r, "%"));
    })) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No exams scheduled.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Grades"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => open("grade", null, { subj: id }) }, "+ Add grade")), grades.length ? /* @__PURE__ */ React.createElement("table", { className: "g" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "Assessment"), /* @__PURE__ */ React.createElement("th", null, "Part"), /* @__PURE__ */ React.createElement("th", { className: "n" }, "Score"), /* @__PURE__ */ React.createElement("th", { className: "n" }, "Weight"))), /* @__PURE__ */ React.createElement("tbody", null, grades.map((g) => /* @__PURE__ */ React.createElement("tr", { key: g.id, className: "clickable", onClick: () => open("grade", g) }, /* @__PURE__ */ React.createElement("td", null, g.name), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: "kind" + (g.kind === "exam" ? " exam" : "") }, g.kind === "exam" ? "Exam" : "CC")), /* @__PURE__ */ React.createElement("td", { className: "n b" }, g.score, "/", g.max), /* @__PURE__ */ React.createElement("td", { className: "n" }, "\xD7", g.weight))))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No grades yet."), /* @__PURE__ */ React.createElement("p", { className: "tiny muted", style: { marginBottom: 0 } }, "Module average = exam \xD7 ", m.examW, "% + continuous assessment \xD7 ", 100 - m.examW, "%", A.prov ? ". Until both parts have grades, the average uses what exists." : ".")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Notes"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: newNote }, "+ New note")), notes.length ? /* @__PURE__ */ React.createElement("ul", { className: "list" }, notes.slice(0, 6).map((n) => /* @__PURE__ */ React.createElement("li", { key: n.id, className: "item clickable", onClick: () => openNote(n.id) }, /* @__PURE__ */ React.createElement(Icon, { n: "notes", width: "18", height: "18", style: { color: m.color, flex: "none" } }), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b ellip" }, n.title || "Untitled"), /* @__PURE__ */ React.createElement("div", { className: "muted tiny ellip" }, n.body.replace(/[#*`=]/g, "").split("\n").find((l) => l.trim()) || "Empty note"))))) : /* @__PURE__ */ React.createElement("div", { className: "empty" }, "No notes for this module.")), /* @__PURE__ */ React.createElement("section", { className: "card" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Flashcards"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => open("card", null, { subj: id }) }, "+ New card")), /* @__PURE__ */ React.createElement("div", { className: "row nowrap", style: { gap: 16 } }, /* @__PURE__ */ React.createElement(Ring, { pct: mast, size: 70, stroke: 8, color: m.color }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, mast, "%")), /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("div", { className: "b" }, cards.length, " cards \xB7 ", due, " due today"), /* @__PURE__ */ React.createElement("div", { className: "muted small" }, mast, "% mastered (level 4 or above)")), /* @__PURE__ */ React.createElement("button", { className: "btn sun", disabled: !cards.length, onClick: review }, /* @__PURE__ */ React.createElement(Icon, { n: "play" }), due ? "Review" : "Practise")), /* @__PURE__ */ React.createElement("p", { className: "tiny muted", style: { marginBottom: 0 } }, "Tip: write ", /* @__PURE__ */ React.createElement("b", null, "question :: answer"), " lines in a note to create cards in one click.")), /* @__PURE__ */ React.createElement("section", { className: "card span2" }, /* @__PURE__ */ React.createElement("div", { className: "ch" }, /* @__PURE__ */ React.createElement("h2", null, "Resources"), /* @__PURE__ */ React.createElement("span", { className: "tiny muted b" }, "Course page, Moodle, slides, GitHub repo, videos\u2026")), (m.links || []).length > 0 && /* @__PURE__ */ React.createElement("div", { className: "links" }, m.links.map((l) => /* @__PURE__ */ React.createElement("div", { key: l.id, className: "lk" }, /* @__PURE__ */ React.createElement("a", { href: l.u, target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ React.createElement(Icon, { n: "link", width: "16", height: "16" }), /* @__PURE__ */ React.createElement("span", { className: "ellip" }, l.t)), /* @__PURE__ */ React.createElement("span", { className: "tiny muted ellip" }, l.u.replace(/^https?:\/\//i, "")), /* @__PURE__ */ React.createElement("button", { className: "iconbtn", onClick: () => rmLink(l.id), "aria-label": "Remove " + l.t }, /* @__PURE__ */ React.createElement(Icon, { n: "x" }))))), /* @__PURE__ */ React.createElement("form", { className: "row", style: { marginTop: 12 }, onSubmit: addLink }, /* @__PURE__ */ React.createElement("input", { style: { flex: "1 1 200px" }, value: lt, onChange: (e) => setLt(e.target.value), placeholder: "Title (optional)", "aria-label": "Link title" }), /* @__PURE__ */ React.createElement("input", { style: { flex: "2 1 260px" }, value: lu, onChange: (e) => setLu(e.target.value), placeholder: "https://\u2026", "aria-label": "Link address" }), /* @__PURE__ */ React.createElement("button", { className: "btn", disabled: !lu.trim() }, "Add link")))));
  }
  function badgesOf(d) {
    const done = d.tasks.filter((t) => t.status === "done").length, min = sumMin(d.sessions), st = streakOf(d.sessions);
    const w0 = ws(today(), d.settings.weekStart), wm = sumMin(d.sessions.filter((s) => diff(s.date, w0) >= 0 && diff(s.date, w0) < 7));
    return [
      ["First step", "Complete a task", done >= 1, "check"],
      ["Getting things done", "Complete 10 tasks", done >= 10, "tasks"],
      ["Deep worker", "Study 10 hours in total", min >= 600, "focus"],
      ["Marathon", "Study 50 hours in total", min >= 3e3, "bolt"],
      ["On fire", "Keep a 7-day streak", st >= 7, "flame"],
      ["Memory master", "Review 100 flashcards", (d.stats.reviews || 0) >= 100, "cards"],
      ["Note taker", "Write 10 notes", d.notes.length >= 10, "notes"],
      ["Goal crusher", "Hit your weekly goal", wm / 60 >= (Number(d.settings.goal) || 1), "sparkle"],
      ["Fully prepared", "Tick every topic for an exam", d.exams.some((x) => x.topics.length && x.topics.every((t) => t.done)), "exams"],
      ["Honour roll", "Overall average 14/20 or above", (overall(d) || 0) / d.settings.scale >= 0.7, "grades"]
    ];
  }
  function Settings({ ctx, close, tab: t0 }) {
    const { data, commit, setData, say } = ctx;
    const [tab, setTab] = useState(t0 || "profile");
    const [txt, setTxt] = useState("");
    const [msg, setMsg] = useState("");
    const [ask, setAsk] = useState(null);
    const S = (p) => commit((d) => ({ ...d, settings: { ...d.settings, ...p } }));
    const setSub = (id, p) => commit((d) => ({ ...d, subjects: d.subjects.map((s) => s.id === id ? { ...s, ...p } : s) }));
    const copy = () => {
      const j = JSON.stringify(data);
      try {
        navigator.clipboard.writeText(j).then(() => setMsg("Backup copied. Paste it into a note or email to keep it safe."), () => setMsg("Copying was blocked \u2014 select the text below and copy it."));
      } catch (e) {
        setMsg("Copying was blocked \u2014 select the text below and copy it.");
      }
      setTxt(j);
    };
    const imp = () => {
      try {
        const d = JSON.parse(txt);
        if (!d || !Array.isArray(d.subjects)) throw 0;
        setData(normalize({ ...d, sample: false }));
        setMsg("Backup restored.");
        setTxt("");
      } catch (e) {
        setMsg("That text is not a Student Hub backup.");
      }
    };
    const B = badgesOf(data);
    const lv = levelOf(xpOf(data));
    return /* @__PURE__ */ React.createElement(Modal, { title: "Settings & profile", onClose: close, wide: true }, /* @__PURE__ */ React.createElement("div", { className: "chips", style: { marginBottom: 20 } }, [["profile", "Profile"], ["subjects", "Modules"], ["badges", "Achievements"], ["data", "Backup & reset"]].map(([k, l]) => /* @__PURE__ */ React.createElement("button", { key: k, className: "chip" + (tab === k ? " on" : ""), onClick: () => {
      setTab(k);
      setMsg("");
    } }, l))), tab === "profile" && /* @__PURE__ */ React.createElement("div", { className: "fields" }, /* @__PURE__ */ React.createElement("label", { className: "f" }, "Your name", /* @__PURE__ */ React.createElement("input", { value: data.settings.name, onChange: (e) => S({ name: e.target.value }), placeholder: "What should we call you?" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Program", /* @__PURE__ */ React.createElement("input", { value: data.settings.program || "", onChange: (e) => S({ program: e.target.value }), placeholder: "e.g. L2 Computer Science" })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Current semester", /* @__PURE__ */ React.createElement("input", { list: "sems2", value: data.settings.semester, onChange: (e) => S({ semester: e.target.value }) }), /* @__PURE__ */ React.createElement("datalist", { id: "sems2" }, SEMS.map((s) => /* @__PURE__ */ React.createElement("option", { key: s, value: s })))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Weekly study goal (hours)", /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", max: "100", value: data.settings.goal, onChange: (e) => S({ goal: Number(e.target.value) || 1 }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Week starts on", /* @__PURE__ */ React.createElement("select", { value: data.settings.weekStart, onChange: (e) => S({ weekStart: Number(e.target.value) }) }, /* @__PURE__ */ React.createElement("option", { value: 0 }, "Monday"), /* @__PURE__ */ React.createElement("option", { value: 5 }, "Saturday"), /* @__PURE__ */ React.createElement("option", { value: 6 }, "Sunday"))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Grading scale", /* @__PURE__ */ React.createElement("select", { value: data.settings.scale, onChange: (e) => S({ scale: Number(e.target.value) }) }, /* @__PURE__ */ React.createElement("option", { value: 20 }, "Out of 20"), /* @__PURE__ */ React.createElement("option", { value: 100 }, "Out of 100"), /* @__PURE__ */ React.createElement("option", { value: 10 }, "Out of 10"), /* @__PURE__ */ React.createElement("option", { value: 4 }, "GPA 4.0"))), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Focus length (min)", /* @__PURE__ */ React.createElement("input", { type: "number", min: "5", max: "120", value: data.settings.pomo, onChange: (e) => S({ pomo: clamp(Number(e.target.value) || 25, 1, 180) }) })), /* @__PURE__ */ React.createElement("label", { className: "f" }, "Short / long break (min)", /* @__PURE__ */ React.createElement("div", { className: "row nowrap" }, /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", value: data.settings.brk, onChange: (e) => S({ brk: clamp(Number(e.target.value) || 5, 1, 60) }) }), /* @__PURE__ */ React.createElement("input", { type: "number", min: "1", value: data.settings.longBrk, onChange: (e) => S({ longBrk: clamp(Number(e.target.value) || 15, 1, 90) }) }))), /* @__PURE__ */ React.createElement("label", { className: "row nowrap full", style: { gap: 10, fontWeight: 700 } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "check", checked: data.settings.sound, onChange: (e) => S({ sound: e.target.checked }) }), "Play a soft chime when a timer ends"), /* @__PURE__ */ React.createElement("div", { className: "full hint" }, "Shortcuts: ", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "Ctrl K"), " command palette \xB7 ", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "N"), " new task \xB7 ", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "1"), "\u2013", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "0"), " switch section \xB7 ", /* @__PURE__ */ React.createElement("span", { className: "kbd" }, "/"), " search")), tab === "subjects" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("p", { className: "small", style: { marginTop: 0 } }, "Modules have their own section now. Add any course, then set its code, semester, colour, coefficient, credits, teacher, grading split and links."), /* @__PURE__ */ React.createElement("p", { className: "small muted" }, data.subjects.filter((m) => !m.archived).length, " active \xB7 ", data.subjects.filter((m) => m.archived).length, " archived"), /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: () => {
      close();
      ctx.go("modules");
    } }, /* @__PURE__ */ React.createElement(Icon, { n: "modules" }), "Open Modules")), tab === "badges" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginBottom: 16 } }, /* @__PURE__ */ React.createElement(Ring, { pct: lv.pct, size: 70, stroke: 8, color: "var(--sun)" }, /* @__PURE__ */ React.createElement("span", null, lv.L)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { className: "b" }, "Level ", lv.L, " \xB7 ", titleOf(lv.L)), /* @__PURE__ */ React.createElement("div", { className: "small muted" }, lv.need - lv.into, " XP to level ", lv.L + 1, ". Earn XP by finishing tasks (+20), studying (+1 per minute), reviewing cards (+2), revising topics (+10) and writing notes (+5)."))), /* @__PURE__ */ React.createElement("div", { className: "badges" }, B.map(([n, d, ok, ic]) => /* @__PURE__ */ React.createElement("div", { key: n, className: "badgeC" + (ok ? "" : " lock") }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 48 48" }, /* @__PURE__ */ React.createElement("circle", { cx: "24", cy: "24", r: "22", fill: ok ? "var(--sun)" : "var(--soft2)" }), /* @__PURE__ */ React.createElement("g", { transform: "translate(12 12)", stroke: ok ? "#2b1d00" : "currentColor", fill: "none", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: P[ic] }))), /* @__PURE__ */ React.createElement("b", null, n), /* @__PURE__ */ React.createElement("small", null, d)))), /* @__PURE__ */ React.createElement("p", { className: "small muted" }, B.filter((b) => b[2]).length, " of ", B.length, " unlocked")), tab === "data" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("p", { className: "small", style: { marginTop: 0 } }, "Everything is stored in this browser only \u2014 nothing is uploaded. To move to another device or keep a safe copy, copy a backup and paste it into \u201CRestore\u201D there."), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: copy }, "Copy backup"), /* @__PURE__ */ React.createElement("span", { className: "tiny muted" }, data.tasks.length, " tasks \xB7 ", data.notes.length, " notes \xB7 ", data.cards.length, " cards \xB7 ", data.sessions.length, " sessions")), /* @__PURE__ */ React.createElement("label", { className: "f", style: { marginTop: 16 } }, "Restore from a backup", /* @__PURE__ */ React.createElement("textarea", { rows: "4", placeholder: "Paste backup text here", value: txt, onChange: (e) => setTxt(e.target.value) })), /* @__PURE__ */ React.createElement("div", { className: "row", style: { marginTop: 10 } }, /* @__PURE__ */ React.createElement("button", { className: "btn", disabled: !txt.trim(), onClick: imp }, "Restore this backup")), /* @__PURE__ */ React.createElement("hr", { className: "sep" }), ask ? /* @__PURE__ */ React.createElement("div", { className: "row", style: { padding: 14, borderRadius: 14, background: "var(--soft)" } }, /* @__PURE__ */ React.createElement("span", { className: "grow b small" }, ask === "blank" ? "Erase everything and start with an empty hub?" : "Replace your data with the sample data?"), /* @__PURE__ */ React.createElement("button", { className: "btn sm", onClick: () => setAsk(null) }, "Cancel"), /* @__PURE__ */ React.createElement("button", { className: "btn sm danger", onClick: () => {
      const prev = data;
      setData(ask === "blank" ? blank() : seed());
      setAsk(null);
      setMsg("Done. Copy a backup first next time if you want to keep old data.");
    } }, "Yes, continue")) : /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "btn danger", onClick: () => setAsk("blank") }, "Start fresh (erase all)"), /* @__PURE__ */ React.createElement("button", { className: "btn", onClick: () => setAsk("sample") }, "Load sample data"))), msg && /* @__PURE__ */ React.createElement("p", { className: "b small", role: "status", style: { marginBottom: 0 } }, msg), /* @__PURE__ */ React.createElement("div", { className: "mfoot" }, /* @__PURE__ */ React.createElement("button", { className: "btn pri", onClick: close }, "Done")));
  }
  createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(App, null));
})();
