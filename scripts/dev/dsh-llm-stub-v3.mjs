export class BlockAssembler {
  constructor(){ this.text=""; this._finish=undefined; }
  push(chunk){
    if(!chunk) return;
    if(chunk.type==="text-delta") this.text+=chunk.text;
    else if(chunk.type==="finish") this._finish=chunk.reason;
  }
  get finish(){ return this._finish ?? {kind:"stop"}; }
  blocks(){ return this.text ? [{type:"text", text:this.text}] : []; }
}
export function createUserMessage(input){ return input; }
