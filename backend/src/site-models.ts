export const RECOMMENDED_SITE_MODEL="gpt-6.2-sol";
export const SITE_MODEL_OPTIONS=[
 {id:"gpt-6.2-sol",label:"GPT-6.2 Sol · equilíbrio recomendado",input:2,output:10,cached:0.1},
 {id:"gpt-6.1-terra",label:"GPT-6.1 Terra · opção econômica",input:1,output:5,cached:0.05},
 {id:"gpt-6-luna",label:"GPT-6 Luna · menor custo, exige mais revisão",input:0.1,output:0.5,cached:0.01},
 {id:"gpt-6.2-astra",label:"GPT-6.2 Astra · mais potente e caro",input:8,output:40,cached:0.4},
].map(x=>({...x,checked_at:"2026-12-02",source:"https://developers.openai.com/api/docs/pricing"}));
