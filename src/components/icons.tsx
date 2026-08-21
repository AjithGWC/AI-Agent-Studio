import {
  Activity,
  Bot,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Moon,
  Play,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Star,
  Sun,
  Terminal,
  User,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import type { LucideProps } from 'lucide-react'

export type IconSize = 'xs' | 'sm' | 'm' | 'lg' | 'xl' | 'xxl'

const ICON_SIZES: Record<IconSize, number> = {
  xs: 12,
  sm: 16,
  m: 18,
  lg: 22,
  xl: 28,
  xxl: 36,
}

function resolveSize(size: IconSize | number | undefined, fallback: IconSize): number {
  if (typeof size === 'number') return size
  return ICON_SIZES[size ?? fallback]
}

export interface IconProps extends Omit<LucideProps, 'size'> {
  size?: IconSize | number
}

export function DashboardIcon({ size, ...props }: IconProps) {
  return <LayoutDashboard strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function AgentsIcon({ size, ...props }: IconProps) {
  return <Bot strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function SkillsIcon({ size, ...props }: IconProps) {
  return <Star strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function FilesIcon({ size, ...props }: IconProps) {
  return <FileText strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function EnvironmentsIcon({ size, ...props }: IconProps) {
  return <Layers strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function VaultsIcon({ size, ...props }: IconProps) {
  return <Lock strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function SignOutIcon({ size, ...props }: IconProps) {
  return <LogOut strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function PlusIcon({ size, ...props }: IconProps) {
  return <Plus strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function ChevronLeftIcon({ size, ...props }: IconProps) {
  return <ChevronLeft strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function ChevronDownIcon({ size, ...props }: IconProps) {
  return <ChevronDown strokeWidth={1.8} size={resolveSize(size, 'xs')} {...props} />
}

export function UserIcon({ size, ...props }: IconProps) {
  return <User strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function SparkleIcon({ size, ...props }: IconProps) {
  return <Sparkles strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function SendIcon({ size, ...props }: IconProps) {
  return <Send strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function PlugIcon({ size, ...props }: IconProps) {
  return <Plug strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function ExpandIcon({ size, ...props }: IconProps) {
  return <Maximize2 strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function CollapseIcon({ size, ...props }: IconProps) {
  return <Minimize2 strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function ZoomInIcon({ size, ...props }: IconProps) {
  return <ZoomIn strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function ZoomOutIcon({ size, ...props }: IconProps) {
  return <ZoomOut strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function BrainIcon({ size, ...props }: IconProps) {
  return <Brain strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function ActivityIcon({ size, ...props }: IconProps) {
  return <Activity strokeWidth={1.8} size={resolveSize(size, 'm')} {...props} />
}

export function SunIcon({ size, ...props }: IconProps) {
  return <Sun strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function MoonIcon({ size, ...props }: IconProps) {
  return <Moon strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function SearchIcon({ size, ...props }: IconProps) {
  return <Search strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function FilterIcon({ size, ...props }: IconProps) {
  return <Filter strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function PlayIcon({ size, ...props }: IconProps) {
  return <Play strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function TerminalIcon({ size, ...props }: IconProps) {
  return <Terminal strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function ZapIcon({ size, ...props }: IconProps) {
  return <Zap strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function CpuIcon({ size, ...props }: IconProps) {
  return <Cpu strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function CopyIcon({ size, ...props }: IconProps) {
  return <Copy strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function CheckIcon({ size, ...props }: IconProps) {
  return <Check strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function EyeIcon({ size, ...props }: IconProps) {
  return <Eye strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function EyeOffIcon({ size, ...props }: IconProps) {
  return <EyeOff strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}

export function RefreshIcon({ size, ...props }: IconProps) {
  return <RefreshCw strokeWidth={1.8} size={resolveSize(size, 'sm')} {...props} />
}
