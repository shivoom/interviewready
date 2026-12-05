import test from 'node:test';
import assert from 'node:assert/strict';
import {sampleProfile,profileSchema,demoQuestions,demoFollowup,demoFeedback,feedbackSchema,sampleAnswer} from '../lib/interview.ts';
test('three- and five-question demos honor the requested mode and role',()=>{
 for(const count of [3,5])for(const mode of ['Behavioral','Technical','Mixed']){
 const p={...sampleProfile,count,mode};assert.equal(profileSchema.safeParse(p).success,true);
 const qs=demoQuestions(p);assert.equal(qs.length,count);assert.ok(qs[0].text.includes('CampusSwap'));assert.ok(qs.some(q=>q.text.includes(p.role))||mode==='Technical');
 if(mode==='Technical')assert.ok(qs.every(q=>q.kind.includes('Technical')));
 if(mode==='Behavioral')assert.ok(qs.every(q=>!q.kind.includes('Technical')));
 for(const q of qs){assert.ok(sampleAnswer(q).length>80);assert.equal(feedbackSchema.safeParse(demoFeedback(q)).success,true);}
 }
});
test('follow-up refers to the actual first answer and has a demo sample',()=>{
 const q=demoFollowup('I built a solar-powered rover for my robotics class.');
 assert.match(q.text,/solar-powered rover/);assert.match(q.kind,/Follow-up/);assert.ok(sampleAnswer(q).length>80);assert.equal(feedbackSchema.safeParse(demoFeedback(q)).success,true);
});
test('rejects unsupported lengths, empty roles, and oversized input',()=>{
 assert.equal(profileSchema.safeParse({...sampleProfile,count:4}).success,false);
 assert.equal(profileSchema.safeParse({...sampleProfile,role:' '}).success,false);
 assert.equal(profileSchema.safeParse({...sampleProfile,experience:'x'.repeat(12001)}).success,false);
});
test('demo coaching remains explicitly illustrative and does not invent metrics',()=>{
 const f=demoFeedback();assert.match(f.improvement,/not an assessment/);assert.match(f.revision,/\[an outcome/);assert.ok(Object.values(f).every(x=>typeof x!=='number'||(x>=1&&x<=5)));
});

test('practice score emphasizes relevance and supporting detail while demo scores stay familiar', async () => {
 const { practiceScore } = await import('../lib/practice-score.ts');
 const base = demoFeedback();
 const strongContent = { ...base, relevance: 5, examples: 5, clarity: 1, structure: 1 };
 const weakContent = { ...base, relevance: 1, examples: 1, clarity: 5, structure: 5 };
 assert.equal(practiceScore([strongContent], false), 72);
 assert.equal(practiceScore([weakContent], false), 48);
 assert.equal(practiceScore([strongContent, weakContent], false), 60);
 assert.equal(practiceScore([base], true), 70);
});
