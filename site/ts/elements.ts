import { HDC2Menu } from "./hdc2-menu";

export const statsViewButton = document.getElementById("stats")!;
export const gameViewButton = document.getElementById("game")!;
export const menuViewButton = document.getElementById("menu")!;
export const helpViewButton = document.getElementById("help")!;

export const viewArea = document.getElementById("view")!;

export const multiverseTemplate =
  document.getElementById("multiverse-template")! as HTMLTemplateElement;

export const multiversesViewTemplate =
  document.getElementById("multiverses-view-template")! as HTMLTemplateElement;

export const statsViewTemplate =
  document.getElementById("stats-view-template")! as HTMLTemplateElement;

export const timestepTemplate =
  document.getElementById("ts-template")! as HTMLTemplateElement;

export const timestepLineConnTemplate =
  document.getElementById("ts-line-con-template")! as HTMLTemplateElement;

export const timelinesViewTemplate =
  document.getElementById("timelines-view-template")! as HTMLTemplateElement;

export const instanceViewTemplate =
  document.getElementById("instance-view-template")! as HTMLTemplateElement;

export const timelineInfoTemplate =
  document.getElementById("timeline-info-template")! as HTMLTemplateElement;

export const mainMenuTemplate =
  document.getElementById("main-menu-template")! as HTMLTemplateElement;

export const helpTemplate =
  document.getElementById("help-view-template")! as HTMLTemplateElement;

export const newMvActionButton = document.getElementById("new-mv")!;
export const deleteMvActionButton = document.getElementById("delete-mv")!;
export const mvEditNicknameActionButton = document.getElementById("mv-editnickname")!;
export const multiverseEnterActionButton = document.getElementById("mv-enter")!;

export const deleteTsActionButton = document.getElementById("delete-ts")!;
export const forkTsActionButton = document.getElementById("fork-ts")!;
export const isolateTlActionButton = document.getElementById("isolate-tl")!;
export const tsEditNicknameActionButton = document.getElementById("ts-editnickname")!;
export const timestepEnterActionButton = document.getElementById("ts-enter")!;

// Local load menu elements

export const localLoadMenu: HDC2Menu
  = document.getElementById("local-load-menu")! as HDC2Menu;

export const localLoadFileInput: HTMLInputElement
  = document.getElementById("local-load-file")! as HTMLInputElement;
