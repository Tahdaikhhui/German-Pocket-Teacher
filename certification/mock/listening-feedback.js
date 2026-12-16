// Post-submission only. Match the prompt and a phrase in the sentence that
// contains the recorded evidence. Never infer an answer from a track number.
const tips = new Map([
  ['Wohin fährt der Zug?', 'Der Zug nach', 'Nach introduces the destination. Listen for the city that follows it.'],
  ['Wann fährt der Zug heute ab?', 'fährt heute um', 'The time between um and Uhr gives today’s departure. The minutes in the next sentence describe the delay.'],
  ['Wann sollte der Zug nach Plan abfahren?', 'sollte heute um', 'Sollte … abfahren gives the scheduled time. Use it directly without adding the delay.'],
  ['Von welchem Gleis fährt der Zug?', 'Gleis', 'Gleis means track. The number immediately after it tells you where to board.'],
  ['Wie groß ist die Verspätung?', 'Minuten Verspätung', 'The number just before Minuten tells you how long the delay is.'],
  ['Wo bekommt man Fahrkarten?', 'Die Fahrkarten bekommen Sie', 'The words after bekommen Sie tell you where to get a ticket.'],

  ['Bei wem ist der Termin?', 'Termin ist bei', 'Bei introduces the person you are seeing. Listen for the title and surname together.'],
  ['Wo ist die Praxis?', 'Die Praxis ist', 'The location follows ist. Erdgeschoss is the ground floor and Stock refers to a floor in the building.'],
  ['Was bestellt die Person zu essen?', 'Ich möchte', 'Ich möchte is a polite way to order. The food comes first in this order.'],
  ['Was bestellt die Person zu trinken?', 'Ich möchte', 'The order has two parts joined by und. The second item is the drink.'],
  ['Wo sitzt die Person?', 'Ich sitze', 'Ich sitze means “I’m sitting.” The following phrase describes the seat.'],
  ['Wie viel kostet es?', 'Zusammen kostet', 'Zusammen signals the total price for the food and drink together.'],
  ['Wie bezahlt die Person?', 'Ich bezahle', 'The words after bezahle give the payment method. Bar means in cash.'],

  ['Wann beginnt der Unterricht?', 'beginnt der Unterricht um', 'Beginnt means “starts.” Listen for the clock time after um.'],
  ['Welches Fach ist zuerst?', 'Wir haben zuerst', 'Zuerst means “first.” The subject comes before the room number.'],
  ['In welchem Raum?', 'in Raum', 'Raum means room. Listen for its number immediately after the noun.'],
  ['Was sollen die Schüler mitbringen?', 'Bitte bringt', 'Bringt … mit is a request to a group. The item to bring sits between the two verb parts.'],
  ['Was ist im Angebot?', 'im Angebot', 'Im Angebot means “on special offer.” Listen again for the product just before that phrase.'],
  ['Wie viel kostet der Einkauf?', 'Der Einkauf', 'Listen for kostet and the amount in euros. This is the total for the purchase.'],
  ['Wie bezahlt die Kundin?', 'Sie bezahlt', 'The payment method follows bezahlt. The later number identifies the checkout.'],
  ['An welcher Kasse?', 'an Kasse', 'An Kasse introduces a checkout number. Listen for the number after Kasse.'],
  ['Wann schließt das Geschäft?', 'Geschäft schließt', 'Schließt means “closes.” The time follows um.'],

  ['Wer spricht?', 'hier ist', 'On the phone, hier ist introduces the caller. Listen for the name before the pause.'],
  ['Wann treffen sie sich vor der Bibliothek?', 'vor der Bibliothek', 'The meeting outside the library is in the morning. Danach introduces a separate evening plan.'],
  ['Wann ist das Treffen?', 'Wir treffen uns am', 'Treffen uns means “meet up.” Am introduces the day and um introduces the time.'],
  ['Welche Buslinie?', 'Linie', 'The number after Linie identifies the bus route.'],
  ['Wohin fährt der Bus?', 'zum', 'Zum is short for zu dem. The place name after it gives the destination.'],
  ['Wann fährt der Bus ab?', 'Die Abfahrt ist um', 'Abfahrt means departure. The clock time tells you when the bus leaves.'],
  ['Wie lange dauert die Fahrt?', 'dauert ungefähr', 'Ungefähr means “about.” Listen for the estimated journey time in minutes.'],

  ['In welcher Stadt ist das Hotel?', 'Hotel in', 'The greeting names the city immediately after Hotel in.'],
  ['Wie lange bleibt der Gast?', 'Sie bleiben', 'Bleiben means “stay.” Count the nights in the booking.'],
  ['Wo ist das Zimmer?', 'Ihr Zimmer ist', 'Listen for the word before Stock. Ersten means first, zweiten means second and dritten means third.'],
  ['Welche Verpflegung steht in der Buchung?', 'In Ihrer Buchung steht', 'Listen for the meal information after the pause. Kein Essen means meals are excluded.'],
  ['An welchem Tag ist die Abreise?', 'auschecken', 'The final verb auschecken identifies the day when the guest can check out.'],
  ['Welche Sendung hat der Paketdienst für Sie?', 'Wir haben', 'The item between haben and für Sie is the delivery. Listen for both its description and its name.'],
  ['Wo kann man die Sendung abholen?', 'die Sendung', 'The collection point comes before abholen, which means “pick up.”'],
  ['Ab wann kann man sie abholen?', 'Kommen Sie bitte am', 'Ab before a clock time means “from.” This is the earliest collection time.'],
  ['Was muss man zeigen?', 'zeigen Sie', 'Zeigen means “show.” The request ends with the document you need.'],
  ['Was ist neu?', 'heute neue', 'Neue describes what has just arrived. Listen for the plural noun after it.'],
  ['Wie lange darf man die Medien ausleihen?', 'ausleihen', 'Für marks a period of time here. Count the weeks you can keep the loan.'],
  ['Was soll man zeigen?', 'Bitte zeigen Sie', 'The polite request Bitte zeigen Sie introduces the document you need to present.'],
  ['Wann schließt die Bibliothek?', 'schließen wir um', 'The weekday sets the context. The words after um give the closing time.'],

  ['Was repariert die Werkstatt?', 'Wir reparieren', 'The noun after reparieren names the object in the workshop.'],
  ['Was ist das Problem?', 'Das Problem', 'Listen after the pause for the part that is faulty or the description of the fault.'],
  ['Was kostet die Reparatur?', 'Die Reparatur kostet', 'The verb kostet introduces the price. Listen up to Euro.'],
  ['Wie kann man bezahlen?', 'bezahlen', 'Listen just before bezahlen for the payment method. Bar means in cash.'],
  ['Um welche Sportart geht es?', 'Unser Kurs für', 'The activity after für tells you which sport the club offers.'],
  ['Wo ist die Wohnung?', 'Die Wohnung in', 'The city follows in. Details about rooms come after hat.'],
  ['Wie viele Zimmer hat sie?', 'Zimmer', 'Listen for the number directly before Zimmer. The floor is described in another sentence.'],
  ['Was hat die Wohnung außerdem?', 'Zimmer und', 'Außerdem asks for an extra feature. Und introduces it after the room count.'],
  ['In welchem Stock liegt sie?', 'Sie liegt', 'Sie refers to die Wohnung. The word before Stock identifies its floor.'],
  ['Welche Sprache wird gelernt?', 'Der Kurs für', 'The language follows für. Beginnt then introduces the course schedule.'],
  ['Wann beginnt der Kurs?', 'beginnt am', 'The weekday follows am and the starting time follows um.']
].map(([prompt, anchor, tip]) => [prompt, [[anchor, tip]]]));

// Some prompts are shared across different situations.
tips.set('An welchem Tag?', [
  ['Besichtigung', 'Besichtigung means viewing. The weekday after am tells you when you can see the flat.'],
  ['zur Abholung', 'Zur Abholung means “for collection.” Listen for the weekday when you can pick up the repaired item.'],
  ['schließen wir', 'The day at the start of the sentence tells you when these library hours apply.'],
  ['Kommen Sie bitte am', 'The weekday follows am. Ab introduces the earliest pickup time.'],
  ['Unterricht', 'The weekday comes before beginnt. The time comes later in the same sentence.'],
  ['treffen wir uns', 'Am introduces the day of the meeting. The later evening event is a separate plan.'],
  ['treffen uns am', 'The meeting day follows am. Listen for it before the clock time.'],
  ['und zwar am', 'Und zwar introduces precise details of the appointment. The weekday comes first.'],
  ['Kurs für', 'Listen for am before the weekday. The next time expression begins with um.']
]);
tips.set('Um wie viel Uhr?', [
  ['und zwar am', 'In the appointment details, listen past the weekday to the clock time after um.'],
  ['Unser Kurs für', 'The club names the sport and day first. Um marks the start time.']
]);
tips.set('Wo findet der Kurs statt?', [
  ['Wir treffen uns', 'The club tells you where the group meets immediately after treffen uns.'],
  ['in Raum', 'The course announcement ends this sentence with the room number.']
]);
tips.set('Was soll man mitbringen?', [
  ['fehlt noch', 'Fehlt noch identifies what is missing. The pronoun ihn in the next sentence refers back to the salad.'],
  ['ist für den Kurs nötig', 'Nötig means “needed.” The following ihn refers back to the laptop.'],
  ['bringen Sie', 'Bringen Sie … mit is a polite request. Listen between the two verb parts for what to bring.'],
  ['Bitte nimm', 'Nimm … mit is a request to take something along. The words between the two parts name the item.'],
  ['Bitte bringt', 'Bringt … mit addresses the whole group. Listen for the equipment between the two verb parts.'],
  ['Bitte bring', 'Bring … mit is addressed to one friend. The requested item comes in the middle.']
]);
tips.set('Wo gibt es Tickets?', [
  ['Tickets gibt es', 'The phrase after gibt es tells you where tickets are available.'],
  ['Fahrkarten können Sie', 'Fahrkarten means tickets. Listen before kaufen for the place to buy them.']
]);
tips.set('Was ist geplant?', [
  ['am Abend zum', 'Danach introduces the evening activity after the earlier meeting at the library.'],
  ['einladen', 'Einladen means to invite. Listen after zu for the event in this invitation.'],
  ['Wir feiern', 'Feiern means “celebrate.” Listen for the occasion that follows.'],
  ['Wir machen', 'The speaker names the activity after machen. The details of when and where come next.'],
  ['Es ist ein', 'The speaker names the event after Es ist ein, then gives the meeting arrangements.']
]);

export function listeningFeedback(prompt, script, evidence) {
  if (!evidence || !script) return null;
  const sentences = script.match(/[^.!?]+[.!?]?/gu) || [];
  for (const raw of sentences) {
    const sentence = raw.trim();
    const pos = sentence.indexOf(evidence);
    if (pos < 0) continue;
    const match = tips.get(prompt)?.find(([anchor]) => sentence.includes(anchor));
    if (match) return {before:sentence.slice(0,pos), after:sentence.slice(pos + evidence.length), tip:match[1]};
  }
  return null;
}
