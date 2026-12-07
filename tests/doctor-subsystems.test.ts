import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { runSubsystemDoctors, type SubsystemExecutor } from "../src/doctor/subsystems";
const fixed = (byBin: Record<string,{status:number|"timeout"|null;output?:string}>): SubsystemExecutor => bin => ({...byBin[bin]??{status:null},output:byBin[bin]?.output??""});
describe("subsystem diagnostics",()=>{
 it("reports each remaining subsystem independently",()=>{const r=runSubsystemDoctors("/tmp/x",fixed({skills:{status:1,output:"broken"},"code-review-graph":{status:null}}));const by=Object.fromEntries(r.map(x=>[x.name,x]));expect(r).toHaveLength(2);expect(by.skills?.status).toBe("FAIL");expect(by["code-review-graph"]?.status).toBe("ABSENT");});
 it("a timeout does not stop the other diagnostics",()=>{const r=runSubsystemDoctors("/tmp/x",fixed({skills:{status:"timeout"},"code-review-graph":{status:0}}));expect(r).toHaveLength(2);expect(r[0]?.status).toBe("FAIL");expect(r.slice(1).every(x=>x.status==="OK")).toBe(true);});
});

describe("code-review-graph probe",()=>{
 const probe=(withGraph:boolean)=>{
  const root=mkdtempSync(join(tmpdir(),"maestro-probe-"));
  try{
   if(withGraph){mkdirSync(join(root,".code-review-graph"));writeFileSync(join(root,".code-review-graph","graph.db"),"");}
   const calls:string[]=[];
   const results=runSubsystemDoctors(root,(bin,args)=>{calls.push([bin,...args].join(" "));return{status:0,output:"out 1.2.3"};});
   return{calls,graph:results.find(x=>x.name==="code-review-graph")};
  }finally{rmSync(root,{recursive:true,force:true});}
 };
 it("asks only for the version when the project has no graph, so nothing is created",()=>{const{calls,graph}=probe(false);expect(calls).toEqual(["skills list","code-review-graph --version"]);expect(graph?.status).toBe("OK");expect(graph?.detail).toBe("no graph yet (out 1.2.3)");});
 it("asks for the status when the graph exists",()=>{const{calls,graph}=probe(true);expect(calls).toEqual(["skills list","code-review-graph status"]);expect(graph?.detail).toBe("out 1.2.3");});
});
