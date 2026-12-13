import type { Viewer, LearningEvent } from './account/learningTypes';
import { videoQuestions } from './kmeans/videoQuestions';

const ns = 'dm-email-v1:';
let viewer:Viewer|null=null;
const reply = (data:unknown, status=200) => Response.json(data,{status});
const fail = (error:string) => reply({error},400);
const keys: Record<string,number[]> = {
  clustering: [1, 3, 1, 2, 0, 3, 2, 1, 3, 2],
  kmeans: [1, 2, 2, 0, 1, 3, 0, 2, 1, 2, 0, 1, 3, 0, 2, 3],
  agglomerative: [1, 3, 0, 2, 1, 3, 0, 2, 1, 0, 3, 2, 1, 0, 2],
};
type Progress = {sections:string[]; seconds:number[]; ended:boolean; answers:Record<number,number>; firstSeenAt:string};
function read<T>(key:string):T|null { return JSON.parse(localStorage.getItem(ns+key) ?? 'null'); }
function save(key:string,value:unknown){localStorage.setItem(ns+key,JSON.stringify(value));}
export async function demoRequest(path:string, options:RequestInit={}) {
  options.signal?.throwIfAborted();
  if(path==='/api/learning/session'||path.startsWith('/api/auth/')){
    const response=await fetch(path,{...options,cache:'no-store'});
    if(path==='/api/learning/session'&&response.ok) viewer=(await response.clone().json()).viewer;
    if(path==='/api/auth/email/sign-out'&&response.ok)viewer=null;
    return response;
  }
  const now=new Date().toISOString();
  const body=JSON.parse(String(options.body||'{}'));
  if(!viewer) return fail('sign_in_required');
  const id = viewer.id;
  const progressKey = 'progress:'+id;
  if(path==='/api/learning/me') return reply({progress:read(progressKey)});
  if(path==='/api/learning/events'){
    if(id!==body.learnerId) return fail('wrong_user');
    const p:Progress=read<Progress>('data:'+id)??{sections:[],seconds:[],ended:false,answers:{},firstSeenAt:now};
    for(const e of body.events as LearningEvent[]){
      if(e.type==='visit') p.sections=[...new Set([...p.sections,e.section])];
      if(e.type==='video'){p.seconds=[...new Set([...p.seconds,...e.seconds])];p.ended ||= e.ended;}
      if(e.type==='answer') p.answers[e.question]??=e.choice;
    }
    save('data:'+id,p);
    save(progressKey,{firstSeenAt:p.firstSeenAt,lastSeenAt:now,sections:p.sections.length,watched:p.seconds.length,
      ended:p.ended,answered:Object.keys(p.answers).length,score:videoQuestions.filter((q,i)=>p.answers[i]===q.answer).length});
    return reply({saved:true});
  }
  const match=path.match(/^\/api\/assessment\/(clustering|kmeans|agglomerative)\/(pre|post)$/);
  if(match){
    const key='quiz:'+id+path;
    if(options.method==='POST'&&!read(key)){
      const correct=keys[match[1]], selected=body.answers;
      if(!Array.isArray(selected)||selected.length!==correct.length) return fail('invalid_answers');
      const score=correct.filter((c,i)=>selected[i]===c).length;
      save(key,{score,submittedAt:now,...(match[2]==='post'?{correct,selected}:{})});
    }
    return reply({result:read(key)});
  }
  return fail('unavailable');
}
