import Kite from "./Kite.astro";
import NameMorph from "./NameMorph.astro";
import CopyEmail from "./CopyEmail.astro";
import LightsOut from "./LightsOut.astro";
import DoorTicket from "./DoorTicket.astro";
import PayrollCell from "./PayrollCell.astro";
import DotDivider from "./DotDivider.astro";
import Decrypt from "./Decrypt.astro";
import ThinkingOrb from "./ThinkingOrb.astro";

export const labToys: { id: string; title: string; hint: string; Component: any }[] = [
  { id: "kite", title: "Kite", hint: "Move to fly it", Component: Kite },
  { id: "name-morph", title: "Two scripts, one name", hint: "Press to switch", Component: NameMorph },
  { id: "copy-email", title: "Copy email", hint: "Press to copy", Component: CopyEmail },
  { id: "lights-out", title: "Lights out", hint: "Press the moon", Component: LightsOut },
  { id: "door-ticket", title: "Door ticket", hint: "Press to tear the stub", Component: DoorTicket },
  { id: "payroll-cell", title: "Payroll cell", hint: "Press to fix the typo", Component: PayrollCell },
  { id: "dot-divider", title: "Dot divider", hint: "Watch it bounce", Component: DotDivider },
  { id: "decrypt", title: "Decrypt", hint: "Press to scramble", Component: Decrypt },
  { id: "thinking-orb", title: "Thinking orb", hint: "The assistant, thinking", Component: ThinkingOrb },
];
