// Generate a single status update for review in the authenticated D1 console.
const [ref,stage,note='',carrier='',tracking='',eta='']=process.argv.slice(2);
const stages=['review','quoted','approved','building','shipped','delivered','cancelled'];
if(!/^AD-[A-F0-9]{8}-[A-F0-9]{4}$/.test(ref)||!stages.includes(stage)||
 [note,carrier,tracking,eta].some(v=>v.length>500||/[\x00-\x1f]/.test(v))||
 (eta&&!/^\d{4}-\d\d-\d\d$/.test(eta))){
 console.error('node tracking.mjs AD-12345678-ABCD '+stages.join('|')+' [note] [carrier] [tracking] [YYYY-MM-DD]');
 process.exit(1);
}
const values=[ref,stage,note,carrier,tracking,eta].map(v=>v?"'"+v.replaceAll("'","''")+"'":'NULL');
console.log('INSERT INTO kit_events(ref,stage,note,carrier,tracking,eta) VALUES('+values.join(', ')+');');
