export type LeaderboardId = 'fastest_completion' | 'total_score' | 'crystals_collected';
export type LeaderboardMode = 'not_available' | 'in_game' | 'native' | 'native_popup';
export interface LeaderboardEntry { id: string; name: string; score: number; rank: number; photo?: string; }
export interface AchievementInfo { id: string; name: string; description: string; unlocked: boolean; }
export interface PlaygamaLifecycleHandlers { onPause?: (paused: boolean) => void; onAudioEnabled?: (enabled: boolean) => void; }
interface Bridge {
  initialize?: () => Promise<void>;
  EVENT_NAME?: { REWARDED_STATE_CHANGED?: string; INTERSTITIAL_STATE_CHANGED?: string; PAUSE_STATE_CHANGED?: string; AUDIO_STATE_CHANGED?: string };
  platform?: { sendMessage?: (message: string, data?: Record<string,string>) => void; on?: (event: string, callback: (value: unknown) => void) => void; isAudioEnabled?: boolean; isPaused?: boolean };
  advertisement?: { isRewardedSupported?: boolean; isInterstitialSupported?: boolean; rewardedState?: string; interstitialState?: string; showRewarded?: (placement?: string) => void | Promise<void>; showInterstitial?: (placement?: string) => void | Promise<void>; setMinimumDelayBetweenInterstitial?: (seconds: number) => void; on?: (event: string, callback: (state: string) => void) => void };
  leaderboards?: { type?: LeaderboardMode; setScore?: (id: string, score: number) => Promise<void>; getEntries?: (id: string) => Promise<unknown[]>; showNativePopup?: (id: string) => Promise<void> };
  achievements?: { unlock?: (id: string) => Promise<void>; getAchievements?: () => Promise<unknown[]> };
}
declare global { interface Window { bridge?: Bridge; } }
const LOCAL_ACHIEVEMENTS_KEY = 'sky_island_survivor_local_achievements_v1';
const LOCAL_RECORDS_KEY = 'sky_island_survivor_local_records_v1';
const ACHIEVEMENTS: AchievementInfo[] = [
  { id:'first_crystal', name:'First Light', description:'Collect your first Sky Crystal.', unlocked:false },
  { id:'all_crystals', name:'Sky Harmonizer', description:'Collect every crystal in a realm.', unlocked:false },
  { id:'first_boss', name:'Warden Breaker', description:'Defeat the Sky Warden.', unlocked:false },
  { id:'level_two', name:'Into the Ancient Realm', description:'Reach the Ancient Jungle Realm.', unlocked:false },
  { id:'relic_collector', name:'Relic Seeker', description:'Collect all Sky Relics.', unlocked:false },
  { id:'player_level_10', name:'Seasoned Wayfarer', description:'Reach player level 10.', unlocked:false },
  { id:'player_level_30', name:'Master of the Skies', description:'Reach player level 30.', unlocked:false },
];
function isRecord(value: unknown): value is Record<string, unknown> { return Boolean(value) && typeof value === 'object'; }
export function normalizeLeaderboardEntries(value: unknown): LeaderboardEntry[] {
  const rows = isRecord(value) && Array.isArray(value.entries) ? value.entries : value;
  if (!Array.isArray(rows)) return [];
  return rows.filter(isRecord).map((entry,index)=>({
    id: typeof entry.id === 'string' ? entry.id : String(index+1),
    name: typeof entry.name === 'string' && entry.name.trim() ? entry.name : 'Wayfarer',
    score: typeof entry.score === 'number' && Number.isFinite(entry.score) ? entry.score : Number(entry.score)||0,
    rank: typeof entry.rank === 'number' && Number.isFinite(entry.rank) ? entry.rank : index+1,
    ...(typeof entry.photo === 'string' ? {photo:entry.photo} : {}),
  }));
}
class PlaygamaAdapter {
  private initPromise: Promise<boolean> | null = null;
  private initialized = false;
  private adListenersInstalled = false;
  private lifecycleListenersInstalled = false;
  private lifecycleHandlers: PlaygamaLifecycleHandlers = {};
  private pendingRewarded: ((value:boolean)=>void) | null = null;
  private pendingInterstitial: ((value:boolean)=>void) | null = null;
  private get bridge(): Bridge | undefined { return typeof window === 'undefined' ? undefined : window.bridge; }
  private get devMock(): boolean { return import.meta.env?.DEV === true; }

  public init(): Promise<boolean> {
    if (this.initPromise) return this.initPromise;
    const bridge = this.bridge;
    if (!bridge?.initialize) return (this.initPromise = Promise.resolve(false));
    this.initPromise = bridge.initialize().then(()=>{
      this.initialized = true;
      bridge.advertisement?.setMinimumDelayBetweenInterstitial?.(180);
      this.installAdListeners(bridge);
      this.installLifecycleListeners(bridge);
      this.applyInitialLifecycleState();
      return true;
    }).catch(()=>false);
    return this.initPromise;
  }
  private installAdListeners(bridge: Bridge): void {
    if (this.adListenersInstalled) return;
    const ad=bridge.advertisement;
    const rewardEvent=bridge.EVENT_NAME?.REWARDED_STATE_CHANGED;
    const interstitialEvent=bridge.EVENT_NAME?.INTERSTITIAL_STATE_CHANGED;
    if (rewardEvent && ad?.on) ad.on(rewardEvent,state=>{
      if(state!=='rewarded'&&state!=='closed'&&state!=='failed') return;
      const resolve=this.pendingRewarded; this.pendingRewarded=null; resolve?.(state==='rewarded');
    });
    if (interstitialEvent && ad?.on) ad.on(interstitialEvent,state=>{
      if(state!=='closed'&&state!=='failed') return;
      const resolve=this.pendingInterstitial; this.pendingInterstitial=null; resolve?.(state==='closed');
    });
    this.adListenersInstalled=true;
  }
  private installLifecycleListeners(bridge: Bridge): void {
    if(this.lifecycleListenersInstalled) return;
    const p=bridge.platform; if(!p?.on) return;
    const pauseEvent=bridge.EVENT_NAME?.PAUSE_STATE_CHANGED;
    const audioEvent=bridge.EVENT_NAME?.AUDIO_STATE_CHANGED;
    if(pauseEvent) p.on(pauseEvent,value=>this.lifecycleHandlers.onPause?.(value===true));
    if(audioEvent) p.on(audioEvent,value=>this.lifecycleHandlers.onAudioEnabled?.(value===true));
    this.lifecycleListenersInstalled=true;
  }
  private applyInitialLifecycleState(): void {
    const p=this.bridge?.platform;
    this.lifecycleHandlers.onPause?.(p?.isPaused===true);
    this.lifecycleHandlers.onAudioEnabled?.(p?.isAudioEnabled!==false);
  }
  public setLifecycleHandlers(handlers: PlaygamaLifecycleHandlers): void {
    this.lifecycleHandlers=handlers;
    if(this.initialized) this.applyInitialLifecycleState();
  }
  public isRewardedSupported(): boolean { return (this.initialized && this.bridge?.advertisement?.isRewardedSupported===true) || this.devMock; }
  public isInterstitialSupported(): boolean { return (this.initialized && this.bridge?.advertisement?.isInterstitialSupported===true) || this.devMock; }

  private waitForAd(kind:'rewarded'|'interstitial',placement:string):Promise<boolean> {
    const ad=this.bridge?.advertisement;
    const rewarded=kind==='rewarded';
    const supported=rewarded?ad?.isRewardedSupported:ad?.isInterstitialSupported;
    const show=rewarded?ad?.showRewarded:ad?.showInterstitial;
    if(!this.initialized||supported!==true||!show) return Promise.resolve(false);
    return new Promise(resolve=>{
      let timer=0;
      const finish=(result:boolean)=>{
        if(timer) window.clearTimeout(timer);
        if(rewarded&&this.pendingRewarded===finish) this.pendingRewarded=null;
        if(!rewarded&&this.pendingInterstitial===finish) this.pendingInterstitial=null;
        resolve(result);
      };
      if(rewarded){if(this.pendingRewarded)return resolve(false);this.pendingRewarded=finish;}
      else {if(this.pendingInterstitial)return resolve(false);this.pendingInterstitial=finish;}
      timer=window.setTimeout(()=>finish(false),60000);
      try {
        const result=show.call(ad,placement);
        if(result&&typeof (result as Promise<void>).then==='function') void (result as Promise<void>).catch(()=>finish(false));
        const state=rewarded?ad?.rewardedState:ad?.interstitialState;
        if(rewarded&&(state==='rewarded'||state==='closed'||state==='failed')) finish(state==='rewarded');
        if(!rewarded&&(state==='closed'||state==='failed')) finish(state==='closed');
      } catch { finish(false); }
    });
  }
  public showRewarded(placement:'revive_after_death'|'double_level_reward'|'free_healing_potion'):Promise<boolean> {
    if(this.devMock&&this.bridge?.advertisement?.isRewardedSupported!==true) return Promise.resolve(true);
    return this.waitForAd('rewarded',placement);
  }
  public showInterstitial(placement:'level_completed'|'game_restart'):Promise<boolean> {
    if(this.devMock&&this.bridge?.advertisement?.isInterstitialSupported!==true) return Promise.resolve(true);
    return this.waitForAd('interstitial',placement);
  }
  public getLeaderboardType():LeaderboardMode { return this.initialized ? (this.bridge?.leaderboards?.type??'not_available') : 'not_available'; }
  public async submitLeaderboardScore(id:LeaderboardId,score:number):Promise<boolean> {
    const module=this.bridge?.leaderboards;
    if(!this.initialized||!module?.setScore||this.getLeaderboardType()==='not_available'||!Number.isFinite(score)||score<0)return false;
    try{await module.setScore(id,Math.round(score));return true;}catch{return false;}
  }
  public async getLeaderboardEntries(id:LeaderboardId):Promise<{entries:LeaderboardEntry[];status:'loaded'|'unavailable'|'offline'|'local'}>{
    const module=this.bridge?.leaderboards;
    const local=this.localRecordEntries(id);
    if(this.getLeaderboardType()!=='in_game'||!module?.getEntries){
      return{entries:local,status:local.length?'local':'unavailable'};
    }
    try{return{entries:normalizeLeaderboardEntries(await module.getEntries(id)),status:'loaded'};}
    catch{return{entries:local,status:'offline'};}
  }
  public async showNativeLeaderboard(id:LeaderboardId):Promise<boolean>{
    const module=this.bridge?.leaderboards;
    if(!this.initialized||this.getLeaderboardType()!=='native_popup'||!module?.showNativePopup)return false;
    try{await module.showNativePopup(id);return true;}catch{return false;}
  }
  private localAchievementIds():Set<string>{
    try{const raw=typeof window!=='undefined'?window.localStorage.getItem(LOCAL_ACHIEVEMENTS_KEY):null;const parsed:unknown=raw?JSON.parse(raw):[];return new Set(Array.isArray(parsed)?parsed.filter((id):id is string=>typeof id==='string'):[]);}catch{return new Set();}
  }
  public async unlockAchievement(id:string):Promise<boolean>{
    if(!ACHIEVEMENTS.some(item=>item.id===id))return false;
    const unlocked=this.localAchievementIds();if(unlocked.has(id))return true;
    if(this.initialized&&this.bridge?.achievements?.unlock){
      try{await this.bridge.achievements.unlock(id);}catch{/* preserve local offline achievement state */}
    }
    try{
      unlocked.add(id);
      if(typeof window!=='undefined')window.localStorage.setItem(LOCAL_ACHIEVEMENTS_KEY,JSON.stringify([...unlocked]));
      this.bridge?.platform?.sendMessage?.('player_got_achievement');
      return true;
    }catch{return false;}
  }
  public async getAchievements():Promise<AchievementInfo[]>{
    let remote:unknown[]=[];
    try{if(this.initialized&&this.bridge?.achievements?.getAchievements)remote=await this.bridge.achievements.getAchievements();}catch{/* local fallback */}
    const local=this.localAchievementIds();
    return ACHIEVEMENTS.map(item=>({...item,unlocked:local.has(item.id)||(Array.isArray(remote)&&remote.some(entry=>isRecord(entry)&&entry.id===item.id&&entry.unlocked===true))}));
  }
  private readLocalRecords(): Partial<Record<LeaderboardId, number>> {
    try {
      const raw=typeof window!=='undefined'?window.localStorage.getItem(LOCAL_RECORDS_KEY):null;
      const parsed:unknown=raw?JSON.parse(raw):{};
      if(!isRecord(parsed))return{};
      const records:Partial<Record<LeaderboardId,number>>={};
      for(const id of ['fastest_completion','total_score','crystals_collected'] as const){
        const score=parsed[id];
        if(typeof score==='number'&&Number.isFinite(score)&&score>=0)records[id]=score;
      }
      return records;
    } catch { return {}; }
  }
  private localRecordEntries(id:LeaderboardId):LeaderboardEntry[] {
    const score=this.readLocalRecords()[id];
    return score===undefined?[]:[{id:'local-player',name:'You · This Device',score,rank:1}];
  }
  private saveLocalRun(summary:{elapsedSeconds:number;score:number;crystalsCount:number;outcome:'victory'|'defeat'}):void {
    const records=this.readLocalRecords();
    const candidates:Partial<Record<LeaderboardId,number>>={
      total_score:summary.score,
      crystals_collected:summary.crystalsCount,
    };
    if(summary.outcome==='victory')candidates.fastest_completion=summary.elapsedSeconds;
    for(const id of Object.keys(candidates) as LeaderboardId[]){
      const score=candidates[id];
      if(score===undefined)continue;
      const previous=records[id];
      records[id]=previous===undefined?score:id==='fastest_completion'?Math.min(previous,score):Math.max(previous,score);
    }
    try{if(typeof window!=='undefined')window.localStorage.setItem(LOCAL_RECORDS_KEY,JSON.stringify(records));}catch{/* personal records are optional */}
  }

  public async submitRunScores(summary:{elapsedSeconds:number;score:number;crystalsCount:number;outcome:'victory'|'defeat'}):Promise<void>{
    this.saveLocalRun(summary);
    const tasks=[this.submitLeaderboardScore('total_score',summary.score),this.submitLeaderboardScore('crystals_collected',summary.crystalsCount)];
    if(summary.outcome==='victory')tasks.push(this.submitLeaderboardScore('fastest_completion',summary.elapsedSeconds));
    await Promise.all(tasks);
  }
  public notifyGameReady():void{this.bridge?.platform?.sendMessage?.('game_ready');}
  public notifyGameplayStart(level=1):void{this.bridge?.platform?.sendMessage?.('level_started',{world:'sky_islands',level:String(level)});}
  public notifyGameplayStop(outcome:'victory'|'defeat'='victory',level=1):void{
    this.bridge?.platform?.sendMessage?.(outcome==='victory'?'level_completed':'level_failed',{world:'sky_islands',level:String(level)});
  }
}
export const playgama=new PlaygamaAdapter();
