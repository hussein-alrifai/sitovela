import { LayoutTemplate, CalendarDays, ShoppingCart, ChartNoAxesCombined, ShieldCheck, WandSparkles, Scissors, Utensils, BriefcaseBusiness, Camera, ShoppingBag, BedDouble, Wrench, Dumbbell, type LucideIcon } from "lucide-react";
import type { ServiceId, SolutionId } from "@/config/public";
export const serviceIcons:Record<ServiceId,LucideIcon> = {websites:LayoutTemplate,booking:CalendarDays,commerce:ShoppingCart,growth:ChartNoAxesCombined,care:ShieldCheck,studio:WandSparkles};
export const solutionIcons:Record<SolutionId,LucideIcon> = {salons:Scissors,restaurants:Utensils,professionals:BriefcaseBusiness,photographers:Camera,retail:ShoppingBag,hospitality:BedDouble,trades:Wrench,fitness:Dumbbell};
