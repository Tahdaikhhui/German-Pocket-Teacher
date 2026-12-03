// Broad domains group the more specific editorial topics used on individual cards.
const groups = [
 ['Work and education',/work|job|application|school|classroom|universit|stud(y|ies)|training|profess|office|career|emplo|learning room|learning and|in the learning|seminar|workplace|meeting|vocational|project/i],
 ['Society and ideas',/politic|econom|media|argument|research|evidence|academic|societ|culture|policy|formal|negotiat|science|technolog|environment|climate|debate|opinions|analys|sustainab|energy|news|public|community|citizen|election|histori|abstract|data|digital/i],
 ['Travel and services',/travel|direction|transport|ticket|train|station|timetable|city|service|post office|bicycle|commut|accommodation|hotel|journey|public transport|getting around|holiday|railway/i],
 ['Communication',/email|correspond|communicat|telephone|request|conversation|discussion|introduc|greeting|social|invitation|encounter|complaint|question|clarif|opinion/i],
 ['Everyday life',/family|home|house|hous|food|shop|cloth|dress|furnitur|weather|dail|leisur|hobb|sport|swim|health|kitchen|breakfast|recipe|café|animal|routine|laundry|appointment|friend|meal|body|repair|market|garden|cooking|rent|outdoors|neighbou?r/i],
 ['Foundations',/alphabet|sound|spell|verb|adjectiv|number|time|date|calendar|weekday|colour|color|pronoun|basics|personal|amount|description|grammar|core|basic|pronunc|origin|country/i]
];
export function domain(topic){return groups.find(([,rx])=>rx.test(topic))?.[0]||'Other topics'}
