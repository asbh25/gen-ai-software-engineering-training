export const categories=['account_access','technical_issue','billing_question','feature_request','bug_report','other'];
export const priorities=['urgent','high','medium','low'];
export const statuses=['new','in_progress','waiting_customer','resolved','closed'];
export const label=(value:string)=>value.replaceAll('_',' ');
export type Classification={category:string;priority:string;confidence:number;reasoning:string;keywords:string[];rule_version:string};
export type Draft={customer_id:string;customer_email:string;customer_name:string;subject:string;description:string;category:string;priority:string;status:string;assigned_to:string|null;tags:string[];metadata:{source:string;browser:string;device_type:string};auto_classify:boolean};
export type Ticket=Draft & {id:string;created_at:string;updated_at:string;resolved_at:string|null;classification:Classification|null;manual_override:boolean;decisions:unknown[]};
export type Summary={total:number;successful:number;failed:number;ids:string[];errors:{record:number;error:string;fields?:Record<string,string>}[]};
export function blank():Draft {return {customer_id:'',customer_email:'',customer_name:'',subject:'',description:'',category:'other',priority:'medium',status:'new',assigned_to:null,tags:[],metadata:{source:'web_form',browser:'',device_type:'desktop'},auto_classify:true};}
export function toDraft(t:Ticket):Draft { const {customer_id,customer_email,customer_name,subject,description,category,priority,status,assigned_to,tags,metadata}=t; return {customer_id,customer_email,customer_name,subject,description,category,priority,status,assigned_to,tags:[...tags],metadata:{...metadata},auto_classify:false}; }
export async function request<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const options:RequestInit={method};
 if(body instanceof FormData) options.body=body;
 else if(body!==undefined){options.headers={'Content-Type':'application/json'};options.body=JSON.stringify(body);}
 const response=await fetch(path,options);
 if(response.status===204)return undefined as T;
 const data=await response.json();
 if(!response.ok)throw new Error(data.error+(data.fields?' · '+Object.entries(data.fields).map(([k,v])=>`${k}: ${v}`).join('; '):''));
 return data as T;
}
