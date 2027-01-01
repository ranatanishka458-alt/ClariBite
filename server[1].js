const http=require("http"),fs=require("fs"),path=require("path");
const {analyze}=require("./public/engine.js");
const FILES={"/":["index.html","text/html"],"/engine.js":["engine.js","text/javascript"]};
const GROUPS=["child","teen","adult","senior"];
const DATA=path.join(__dirname,"video-requests.jsonl");
const send=(res,code,body,type="application/json")=>{res.writeHead(code,{"Content-Type":type+"; charset=utf-8","X-Content-Type-Options":"nosniff"});res.end(body)};
const json=(res,code,o)=>send(res,code,JSON.stringify(o));
http.createServer((req,res)=>{
  const url=req.url.split("?")[0];
  if(req.method==="GET"&&FILES[url]){const [f,t]=FILES[url];return send(res,200,fs.readFileSync(path.join(__dirname,"public",f)),t)}
  if(req.method!=="POST")return json(res,404,{error:"Not found"});
  let raw="";
  req.on("data",c=>{raw+=c;if(raw.length>10000)req.destroy()});
  req.on("end",()=>{
    let b;try{b=JSON.parse(raw)}catch{return json(res,400,{error:"Invalid JSON"})}
    if(!b||typeof b!=="object")return json(res,400,{error:"Invalid request"});
    if(url==="/api/analyze"){
      if(typeof b.text!=="string"||!GROUPS.includes(b.group))return json(res,400,{error:"Send text and an age group"});
      return json(res,200,analyze(b.text,b.group));
    }
    if(url==="/api/video-requests"){
      const product=String(b.product||"").slice(0,200).trim();
      if(!product)return json(res,400,{error:"Product is required"});
      fs.appendFile(DATA,JSON.stringify({product,at:new Date().toISOString()})+"\n",e=>e?json(res,500,{error:"Could not save"}):json(res,201,{saved:true}));
      return;
    }
    json(res,404,{error:"Not found"});
  });
}).listen(process.env.PORT||3000,()=>console.log("ClariBite running"));
