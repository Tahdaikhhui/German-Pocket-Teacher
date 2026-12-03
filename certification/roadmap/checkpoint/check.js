const base = new URL('../../../', import.meta.url);
const levels = [
  {
    id: 'A1', title: 'A change to an appointment',
    text: 'Hallo Lina, unser Deutschkurs fällt am Dienstag aus. Wir treffen uns am Mittwoch um halb zehn in Raum 4. Bitte bring dein Heft mit. Wenn du nicht kommen kannst, ruf mich an. Viele Grüße, Eva',
    translation: 'Hi Lina, our Tuesday German class is cancelled. We’ll meet on Wednesday at 9:30 in room 4. Please bring your notebook. If you can’t come, call me. Best wishes, Eva',
    questions: [
      ['An welchem Tag findet der Kurs statt?', ['Am Dienstag', 'Am Mittwoch', 'Am Donnerstag'], 1, 'The class on Tuesday is cancelled. “Wir treffen uns am Mittwoch” gives the new day.', 'Read short announcements', 'reading/?level=A1'],
      ['Um wie viel Uhr treffen sich Lina und Eva?', ['Um 9:00 Uhr', 'Um 10:30 Uhr', 'Um 9:30 Uhr'], 2, 'In German, “halb zehn” means half an hour before ten: 9:30.', 'Practise numbers and time', 'pre-a1/?lab=numbers'],
      ['Was soll Lina mitbringen?', ['Ihr Heft', 'Ihren Stift', 'Ihr Wörterbuch'], 0, '“Bitte bring dein Heft mit” tells Lina to bring her notebook.', 'Review German vocabulary', 'library/?level=A1'],
      ['Was soll Lina machen, wenn sie nicht kommen kann?', ['Eine E-Mail schreiben', 'Eva anrufen', 'In Raum 4 warten'], 1, '“Ruf mich an” is a request to call Eva, not to write to her.', 'Practise everyday requests', 'courses/A1/']
    ],
    writingPrompt: 'Write to a classmate. Say you cannot come on Wednesday, suggest Friday at 10:00, and ask whether that time works. Add a greeting and a closing.',
    writingModel: 'Hallo Eva, am Mittwoch kann ich nicht kommen. Können wir uns am Freitag um zehn Uhr treffen? Passt dir das? Viele Grüße, Lina',
    speakingPrompt: 'Say your name and where you live. Then ask a partner what time the course starts and where the classroom is.',
    speakingModel: 'Hallo, ich heiße Lina und wohne in Köln. Um wie viel Uhr beginnt der Kurs? Wo ist der Kursraum?',
    official: 'https://www.goethe.de/en/spr/prf/ueb/pa1.html'
  },
  {
    id: 'A2', title: 'A delayed train and a new pickup time',
    text: 'Hallo Mehmet, mein Zug hat zwanzig Minuten Verspätung. Ich bin deshalb erst um 17:10 Uhr in Bonn. Bitte warte nicht am Bahnhof auf mich. Wir können uns stattdessen um 17:45 Uhr vor der Stadtbibliothek treffen. Sie schließt heute um 18 Uhr. Falls du es bis 17:45 Uhr nicht schaffst, schick mir bitte eine Nachricht. Dann hole ich das Buch morgen allein ab. Viele Grüße, Nora',
    translation: 'Hi Mehmet, my train is twenty minutes late. I won’t be in Bonn until 5:10 p.m. Please don’t wait for me at the station. Instead, we can meet in front of the city library at 5:45 p.m. It closes at 6 p.m. today. If you can’t make it by 5:45, please message me. Then I’ll pick up the book by myself tomorrow. Best wishes, Nora',
    questions: [
      ['Warum kommt Nora später in Bonn an?', ['Der Zug ist verspätet.', 'Sie hat den falschen Zug genommen.', 'Die Bibliothek öffnet später.'], 0, 'Nora says that her train is twenty minutes late. “Deshalb” connects that reason to her later arrival.', 'Follow reasons and results in a text', 'reading/?level=A2'],
      ['Wo schlägt Nora das Treffen vor?', ['Im Zug', 'Am Bahnhof', 'Vor der Stadtbibliothek'], 2, '“Stattdessen” means “instead”. The new meeting point is outside the city library.', 'Review words for changing plans', 'library/?level=A2'],
      ['Wann ist das Treffen geplant?', ['Um 17:10 Uhr', 'Um 17:45 Uhr', 'Um 18 Uhr'], 1, '17:10 is the arrival; 17:45 is the proposed meeting; 18:00 is when the library closes.', 'Listen for several times in one message', 'listening/?level=A2'],
      ['Was macht Nora, wenn Mehmet nicht rechtzeitig kommen kann?', ['Sie holt das Buch morgen allein ab.', 'Sie wartet bis morgen am Bahnhof.', 'Sie gibt das Buch morgen zurück.'], 0, '“Dann hole ich das Buch morgen allein ab” describes the backup plan: she collects it alone tomorrow.', 'Practise conditions and alternative plans', 'courses/A2/']
    ],
    writingPrompt: 'Message a friend who is expecting you. Explain why you will be late, suggest a new time and place, and say what your friend should do if that does not work.',
    writingModel: 'Hallo Mehmet, mein Bus ist ausgefallen, deshalb komme ich später. Können wir uns um 18:15 Uhr vor dem Kino treffen? Wenn dir das zu spät ist, schreib mir bitte. Dann können wir einen anderen Termin vereinbaren. Viele Grüße, Nora',
    speakingPrompt: 'Arrange to meet a partner. Suggest a time and place. Have them reject the time; suggest an alternative and confirm the final plan.',
    speakingModel: 'Hast du am Samstag um drei Zeit? Wir könnten uns vor dem Kino treffen. Wenn es dir um drei nicht passt, geht auch halb fünf. Gut, dann treffen wir uns um halb fünf vor dem Kino.',
    official: 'https://www.goethe.de/en/spr/prf/ueb/pa2.html'
  }
];

function el(tag, text, attrs={}) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  Object.entries(attrs).forEach(([key,value]) => node.setAttribute(key,value));
  return node;
}
function link(path, text) { return el('a',text,{href:new URL(path,base).href}); }
function disclosure(title, body) {
  const node=el('details');node.append(el('summary',title),el('p',body,{lang:'de'}));return node;
}
function hydrate(level) {
  const id=level.id.toLowerCase();
  const card=el('section',undefined,{id,class:'cp-panel cp-paper','aria-labelledby':id+'-heading'});
  card.append(el('h2',level.id+' · '+level.title,{id:id+'-heading'}));
  const text=el('div',undefined,{class:'sheet'});
  text.append(el('p',level.text,{lang:'de'}));card.append(text);
  const form=el('form');
  const feedback=[];
  level.questions.forEach(([prompt, options],i)=>{
    const field=el('fieldset');
    field.append(el('legend',(i+1)+'. '+prompt,{lang:'de'}));
    options.forEach((option,j)=>{
      const label=el('label',undefined,{class:'choice',lang:'de'});
      label.append(el('input',undefined,{type:'radio',name:id+'-'+i,value:String(j)}),el('span',option));field.append(label);
    });
    const note=el('p',undefined,{class:'feedback',hidden:''});
    feedback.push(note);field.append(note);form.append(field);
  });
  const grade=el('button','Check my answers',{type:'submit',class:'cp-button'});
  const reset=el('button','Try again',{type:'reset',class:'cp-button secondary'});
  const status=el('p',undefined,{class:'result',role:'status',tabindex:'-1'});
  const next=el('div',undefined,{hidden:''});
  form.append(grade,' ',reset,status,next);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const answers=new FormData(form);
    let score=0,attempted=0;
    const retry=el('ul'),used=new Set();
    level.questions.forEach(([,options,correct,why,label,path],i)=>{
      const raw=answers.get(id+'-'+i);
      if(raw!==null)attempted++;
      const okay=raw!==null && Number(raw)===correct;
      if(okay)score++;
      else if(!used.has(path)){used.add(path);const entry=el('li');entry.append(link(path,label));retry.append(entry);}
      feedback[i].textContent=(okay?'Correct. ':raw===null?'Not answered. ':'Not quite. ')+'Answer: '+options[correct]+'. '+why;
      feedback[i].hidden=false;
    });
    status.textContent=score+' of '+level.questions.length+' correct · '+attempted+' attempted. Use the explanations below each question.';
    next.replaceChildren(el('h3', retry.childElementCount?'Review before retesting':'Try the next skill'));
    if(retry.childElementCount){next.append(retry);}else{next.append(link('listening/?level='+level.id,'Practise listening at '+level.id));}
    next.hidden=false;status.focus();
  });
  form.addEventListener('reset',()=>{
    feedback.forEach(p=>{p.hidden=true;p.textContent='';});next.hidden=true;status.textContent='';
  });
  const translation=el('details');translation.append(el('summary','English meaning (try the German first)'),el('p',level.translation,{lang:'en'}));
  card.append(form,translation);
  const row=el('div',undefined,{class:'reflection'});
  for(const [name, prompt, model, checks] of [
    ['Writing self-check',level.writingPrompt,level.writingModel,['I covered every requested point.','The recipient can identify the new date or time.','I used a greeting and closing appropriate for the recipient.']],
    ['Speaking self-check',level.speakingPrompt,level.speakingModel,level.id==='A1'?['I gave my name and where I live.','I asked both questions clearly.','I said the words and numbers slowly enough to understand.']:['I offered a time and place.','I responded to a different suggestion.','I confirmed the final plan clearly.']]
  ]){
    const panel=el('section',undefined,{class:'sheet'});
    panel.append(el('h3',name),el('p',prompt),disclosure('Compare with a model answer',model));
    const list=el('ul');checks.forEach(item=>{
      const line=el('li'),label=el('label'); label.append(el('input',undefined,{type:'checkbox'}),' '+item);line.append(label);list.append(line);
    });
    panel.append(list);row.append(panel);
  }
  card.append(row,el('p','Ask a partner or teacher for feedback on writing and speaking. This page does not automatically grade either skill or save your answers.'));
  const refs=el('p',undefined,{class:'brush'});
  refs.append(link('certification/mock/?level='+level.id+'&test=1&mode=practice','Try mock 1 without a timer'),' · ',el('a','Official Goethe-Institut practice (external)',{href:level.official}));card.append(refs);
  return card;
}
document.querySelector('#readiness-packs').append(...levels.map(hydrate));
