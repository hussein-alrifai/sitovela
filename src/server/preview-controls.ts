// Configuration gates stop this application's entry points only; not external Auth/REST APIs.
export const registrationOpen=(env:Record<string,string|undefined>=process.env)=>!env.REGISTRATION_MODE||env.REGISTRATION_MODE==="open";
export const publicTestActionsOpen=(env:Record<string,string|undefined>=process.env)=>!env.PUBLIC_TEST_ACTIONS||env.PUBLIC_TEST_ACTIONS==="enabled";
