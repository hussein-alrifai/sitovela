import {describe,it,expect} from "vitest";
import {parseReleaseWrite,releaseUserRequest,releaseAdminRequest,legalRevision,analyticsRevision} from "../src/config/release";
import {publicGrowthRequest} from "../src/config/growth";
const id="71000000-0000-4000-8000-000000000001";
describe("V0.52 data and controlled pilot boundaries",()=>{
 it("requires current explicit acknowledgement",()=>{const v={revision:legalRevision,locale:"it",accepted:true};expect(parseReleaseWrite(false,"acknowledge",v)).toEqual(v);expect(parseReleaseWrite(false,"acknowledge",{...v,accepted:false})).toBeNull();expect(parseReleaseWrite(false,"acknowledge",{...v,revision:"old"})).toBeNull()});
 it("requires explicit erasure request confirmation",()=>{expect(parseReleaseWrite(false,"request",{kind:"erasure",detail:"",confirm:false})).toBeNull();expect(parseReleaseWrite(false,"request",{kind:"erasure",detail:"",confirm:true})).not.toBeNull()});
 it("disallows arbitrary identity parameters in exports and writes",()=>{expect(releaseUserRequest.safeParse({action:"export",user_id:id}).success).toBe(false);expect(releaseAdminRequest.safeParse({action:"write",operation:"check",value:{},actor:id}).success).toBe(false);expect(parseReleaseWrite(false,"cancel_request",{id,user_id:id})).toBeNull()});
 it("scopes pilot actions and bounds evidence",()=>{expect(parseReleaseWrite(false,"invite",{email:"demo@example.com",days:7})).toBeNull();expect(parseReleaseWrite(true,"invite",{email:"demo@example.com",days:31})).toBeNull();expect(parseReleaseWrite(true,"check",{key:"security",state:"recorded",evidence:""})).toBeNull();expect(parseReleaseWrite(true,"check",{key:"security",state:"recorded",evidence:"Review evidence"})).not.toBeNull()});
 it("requires the current optional statistics acknowledgement marker",()=>{expect(publicGrowthRequest.safeParse({action:"view",site:id}).success).toBe(false);expect(publicGrowthRequest.safeParse({action:"view",site:id,consent_revision:analyticsRevision}).success).toBe(true);expect(publicGrowthRequest.safeParse({action:"view",site:id,consent_revision:"old"}).success).toBe(false)});
});
