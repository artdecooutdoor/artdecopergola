import {synchronize} from './src/shop/automation.js';
import {notify} from './functions/api/admin.js';

// Scheduled Worker only. No public HTTP listener or inbound payment callback.
export default {
 async scheduled(event,env){
  if(env.AUTOMATION_ENABLED!=='yes'||!env.ORDERS||!env.RESEND_API_KEY)return;
  const start=Number(env.AUTOMATION_FROM);
  if(!Number.isSafeInteger(start)||start<=0)return;
  const {results}=await env.ORDERS.prepare(`SELECT o.ref FROM kit_orders o
    LEFT JOIN kit_events e ON e.seq=(SELECT MAX(seq) FROM kit_events WHERE ref=o.ref)
    WHERE o.created>=? AND json_type(o.details,'$.items')='array'
    AND (e.stage IS NULL OR e.stage NOT IN ('delivered','cancelled'))
    ORDER BY o.created,o.ref`).bind(start).all();
  if(!results.length)return;
  const offset=(Math.floor(event.scheduledTime/60000)*5)%results.length;
  // Bound the number of service requests per run. Each run advances at most one step per order.
  for(let i=0;i<Math.min(5,results.length);i++){
   const {ref}=results[(offset+i)%results.length];
   try{await synchronize(env,ref,notify)}catch{console.error('Integration unavailable',ref)}
  }
 }
};
