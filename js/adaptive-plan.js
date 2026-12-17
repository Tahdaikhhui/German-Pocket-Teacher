// Scheduling policy for the study planner. All targets are built from the
// current curriculum. Never use a URL, explanation or draft from a backup.
import { c2Resume } from "./c2-index.js?v=1";
import { candidates } from "./coach-schedule.js?v=1";
import { roleProgress } from "./roleplay-state.js?v=1";
const base = "/German-Pocket-Teacher/";
const count = (n, noun) => n + " " + noun + (n === 1 ? "" : "s");
const nonempty = value => typeof value === "string" && value.trim().length > 0;
const link = (path, level, id) => base + path + "/?level=" + level +
  (id ? "&item=" + encodeURIComponent(id) : "");

function nextTask(rows, read, day, goal) {
  const fresh = rows.filter(x => read("lesson:v10:" + x.id) !== true);
  const preferred = goal === "Work and study" &&
    fresh.find(x => /work|education|study|employment|job|university/i.test(x.topic));
  return preferred || fresh[0] || rows[day % rows.length];
}

function missed(x, read) {
  return x.questions.some((q,i) => {
    const v = read("answer-v10:" + x.id + ":" + i);
    return q.options.includes(v) && v !== q.answer;
  });
}

function reviewable(rows, recall, now) {
  return rows.flatMap(unit => Object.values(recall(unit.id).items)
    .filter(r => r.due && r.due <= now && r.miss)
    .map(r => ({unit, due:r.due}))).sort((a,b)=>a.due-b.due)[0]?.unit;
}

// Each suggestion has a stable identifier so finishing a lesson or correcting
// an answer cannot silently move today's checkmark to the next exercise.
export function recommend({plan, standard, materials, read, finished, recall, now, recent}) {
  const {level, goal} = plan;
  const {guided, foundation, lex, grammar, reading, listening, speaking, writing} = materials;
  const d = new Date(now);
  const day = Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000);
  const byLevel = rows => rows.filter(x=>x.level===level);
  const registry = new Map(), options = [];
  const put = (id, skill, title, url, reason, status = "") => {
    const card = {id, skill, title, url, reason, status};
    registry.set(id, card);
    return card;
  };
  function offer(card, status, reason, priority) {
    if (!card) return;
    card.reason = reason;
    card.status = status;
    // Recent self-reported practice can break a tie. It never counts as a
    // correct answer and cannot clear a mistake or change a review date.
    card.priority = priority - Math.min(3, recent[card.skill] || 0) * 4;
    options.push(card);
  }
  const pre = level === "Pre-A1", advanced = level === "C1" || level === "C2";
  const units = pre ? foundation : byLevel(guided);
  const done = u => pre ? read("foundation:done:"+u.id)===true : finished(u.id);
  const unitURL = u => pre ? base+"pre-a1/?unit="+u.id : u.url || base+"lessons/"+u.id+"/";
  const dueLesson = reviewable(units, recall, now);
  const last = read(pre ? "foundation:last-unit" : "last:"+level);
  const next = units.find(u=>u.id===last && !done(u)) ||
    units.find(u=>!done(u)) || units[day % units.length];
  for (const u of units) {
    const reason = u===dueLesson ? "A question you missed or used help with is due again. Try it from memory."
      : done(u) ? "Revisit this lesson and try the examples without notes."
      : u.id===last ? "Continue the unfinished lesson you last opened."
      : u.goal || "Continue the next step in your course.";
    const url=u===dueLesson ? base+"scenarios/?review=1&unit="+encodeURIComponent(u.id) : unitURL(u)+(level==="C2" ? c2Resume(u.id,read,done(u)) : "");
    put("unit:"+u.id, "Course", u.title, url, reason);
  }
  const lesson = registry.get("unit:"+(dueLesson || next).id);

  if (pre || advanced) {
    const draft = units.find(u=>!done(u) && nonempty(read((pre?"foundation:draft:":"draft:")+u.id)));
    for (const u of units) {
      if (pre) {
        put("voice:"+u.id,"Speaking","Say it aloud · "+u.title,unitURL(u)+"#fzSpoken","Use the speaking prompt, then compare the model.");
        put("draft:"+u.id,"Writing","Continue · "+u.title,unitURL(u)+"#fzDraft","Revisit the writing exercise in this unit.");
      } else {
        for (const [step,name] of [["read","Reading"],["listen","Listening"],["phrases","Vocabulary"],["respond","Writing"]])
          put(step+":"+u.id,name,u.title,unitURL(u)+"&step="+step,"Practise the "+name.toLowerCase()+" task in this "+(level==="C2" ? "lesson." : "seminar."));
      }
    }
    if (pre) {
      const speech = units.find(u=>!read("foundation:spoken:"+u.id,false) && (u===next || done(u))) || next;
      offer(put("sound","Sounds","Hear and repeat the alphabet",base+"pre-a1/?lab=alphabet",""),"Letter names","Listen once, then say each letter before replaying it.",45);
      offer(put("number","Numbers","Catch a German number",base+"pre-a1/?lab=numbers",""),"Number practice","Listen to a number and write it down before checking.",42);
      offer(registry.get("voice:"+speech.id),"Self-practice","Use the speaking prompt and compare your own words with the model.",48);
    } else {
      if (level==="C2") {
        const target = put("speak:"+next.id,"Speaking",next.title,unitURL(next)+"&step=speak","");
        offer(target,"Oral defence","Defend a position, then answer an unexpected objection aloud.",50);
      }
      offer(registry.get("phrases:"+next.id),"Seminar expressions","Reconstruct the expression in its original sentence.",55);
      offer(registry.get("listen:"+next.id),"Seminar audio","Listen for one claim and the evidence that supports it.",48);
      offer(registry.get("read:"+next.id),"Source analysis",level==="C2"?next.goal:"Identify which argument the author qualifies.",40);
      if (!draft) offer(registry.get("respond:"+next.id),"Independent response",level==="C2"?"Draw on both sources and revise against a worked response.":"Summarise the position and give your own reason.",46);
    }
    if (draft) offer(registry.get((pre?"draft:":"respond:")+draft.id),"Draft in progress","Your text is saved. Revise one point before comparing it with the model.",99);
  } else {
    const vocab = byLevel(lex);
    const ready = [];
    for (const x of vocab) {
      const row = read("review:"+x.id);
      if (!row || !Number.isInteger(row.box) || row.box < 1 || row.box > 4 ||
          !Number.isFinite(row.due) || row.due < 0 || row.due > now) continue;
      ready.push({x, due:row.due, missed:row.missed===true});
    }
    ready.sort((a,b)=>Number(b.missed)-Number(a.missed) || a.due-b.due);
    const vocabulary = put("deck","Vocabulary","Recall five words",link("practice",level), "Use the daily deck for a mix of due and new cards.");
    // Resolve a previously selected card even after its due date has changed.
    for (const x of vocab) put("word:"+x.id,"Vocabulary","Recall a word · "+(x.topic||level),
      link("practice",level)+"&card="+encodeURIComponent(x.id),"Open this flashcard and recall the meaning before revealing it.");
    const first = ready[0];
    offer(first ? registry.get("word:"+first.x.id) : vocabulary,
      first ? count(ready.length,"card")+" due" : "Daily deck",
      first ? (first.missed ? "You marked this card for another try. Recall the meaning before revealing it." :
        "Your review date has arrived. Start with the oldest due card.") : vocabulary.reason,
      first ? first.missed ? 99 : 83 : 49);

    const rules = byLevel(grammar);
    const errors = [], untried = [];
    for (const g of rules) {
      const j = read("gram:"+g.id,{})?.[0];
      const tried = Number.isInteger(j) && !!g.practice?.options[j];
      const order = read("gram:order:"+g.id,{})?.miss===true;
      if (order || (tried && j!==g.practice.correct)) errors.push({g,order});
      else if (!tried && g.practice && !read("gram-reviewed:"+g.id)) untried.push(g);
      put("rule:"+g.id,"Grammar",g.title,link("grammar",level)+"&retry=1#"+g.id,
        "Try the question and use the example to check your reasoning.");
    }
    const problem=errors[0], rule = problem?.g || untried[0] || rules[day % rules.length];
    if (rule) offer(registry.get("rule:"+rule.id),
      problem ? count(errors.length,"topic")+" to retry" : "Rule in context",
      problem ? problem.order ? "Your last word order attempt needs another try. Build the sentence from the English cue."
        : "Your previous answer was different from the key. Try the question again before checking." :
        "Read the rule, then use the example to make a sentence about yourself.", problem ? 95 : 38);

    const audio = byLevel(listening);
    if (audio.length) {
      const pool = candidates(audio, read, now);
      const n = pool.due.length, retry=pool.missed.length;
      const coach = put("coach","Listening","Listen and respond",link("listening",level)+"&coach=1",
        "Listen for a detail, decide what to do and build a short German reply.");
      if (n || retry || pool.fresh.length)
        offer(coach,n ? n+" due" : retry ? count(retry,"message")+" to retry" : "Fresh messages",
          n ? "The Listening Coach has a scheduled review. Try normal speed first." :
          retry ? "A Studio answer was missed. Listen for a new detail in the same message." : coach.reason,
          n ? pool.due[0].stage===0 ? 105 : 87 : retry ? 94 : 43);
      else offer(put("listen","Listening","Explore the Listening Studio",link("listening",level),""),
        "Reviews scheduled","Your Coach reviews are scheduled for later. Choose a Studio message for extra practice.",10);
      if (!registry.has("listen")) put("listen","Listening","Explore the Listening Studio",link("listening",level),"Replay a message in the Studio.");
    }
    for (const [skill,rows] of [["Reading",byLevel(reading)],["Writing",byLevel(writing)],["Speaking",byLevel(speaking)]]) {
      if (!rows.length) continue;
      const isDone = x => read("lesson:v10:"+x.id)===true;
      const complete = rows.filter(isDone).length;
      const status = complete+" of "+rows.length+" marked complete";
      const works = rows.filter(x=>skill==="Writing" && !isDone(x) && nonempty(read("draft:"+x.id)));
      const mistakes = rows.filter(x=>skill==="Reading" && missed(x,read));
      const spokenTransfer = skill==="Speaking" && rows.find(x=>
        !isDone(x) && byLevel(writing).some(w=>w.topic===x.topic && isDone(w)));
      const choice = works[0] || mistakes[0] || spokenTransfer || nextTask(rows,read,day,goal);
      for (const x of rows) {
        put("studio:"+x.id,skill,x.title,link(skill.toLowerCase(),level,x.id)+(skill==="Reading"?"&retry=1":""),
          skill==="Writing" ? "Draft your own reply and compare it with the example." :
          skill==="Speaking" ? "Say a response aloud and compare it yourself. No automatic speech score." :
          "Read for a specific clue before checking your answer.");
      }
      const card=registry.get("studio:"+choice.id);
      const related = !!spokenTransfer;
      offer(card,works.length ? count(works.length,"unfinished draft") :
        mistakes.length ? count(mistakes.length,"text")+" to retry" : status,
        works.length ? "You have a saved draft. Revise it, then compare it with the example." :
        mistakes.length ? "Recheck a detail you missed. Your earlier answer stays saved until you submit a new one." :
        related ? "You have written about this topic. Try explaining it aloud without reading your draft." : card.reason,
        works.length ? 91 : mistakes.length ? 93 : complete===rows.length ? 15 :
          related ? 66 : 46 - Math.floor(10*complete/rows.length));
    }
    const focus = standard[2];
    if (goal==="Certificate preparation") {
      const url = level.startsWith("B") ? base+"certification/advanced/?level="+level : focus.url;
      offer(put("exam","Exam practice","Choose an unofficial practice paper",url,""),
        "Your study goal","Review the practice format. Opening this page does not start a timed paper.",78);
    }
    if (goal==="Work and study") offer(put("work","Work and study","Practise workplace situations",link("domains",level),""),
      "Your study goal","Choose a situation and adapt one example to your work or studies.",62);
  }
  const conversations = byLevel(materials.scenarios || []).map(u => {
    const {count, started} = roleProgress(u.id, read);
    const card = put("talk:"+u.id, "Conversation", u.title,
      base+"scenarios/?talk="+u.id+"&level="+level,
      started ? "Continue your saved conversation and compare your reply." :
      count === 1 ? "Choose a different reply to explore the other path." :
      "Make a choice, build a sentence and respond in your own words.");
    return {card, count, started};
  });
  const talk = conversations.find(c=>c.started) || conversations.find(c=>c.count===1) ||
    conversations.find(c=>!c.count) || conversations[0];
  if (talk) offer(talk.card, talk.started ? "In progress" : talk.count+" of 2 paths",
    talk.card.reason, talk.started ? 80 : talk.count===1 ? 52 : 35);
  // Rotate equally useful activities over local calendar days. Scores order
  // suggested tasks only. They have no meaning as proficiency estimates.
  const offset = day % Math.max(1,options.length);
  const ranked = options.slice(offset).concat(options.slice(0,offset)).sort((a,b)=>b.priority-a.priority);
  return {registry, options, recommended:[lesson,...ranked.slice(0,2)]};
}
