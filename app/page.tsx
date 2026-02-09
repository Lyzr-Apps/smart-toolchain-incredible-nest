'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  RiDashboardLine, RiAppsLine, RiRocketLine, RiSettings3Line,
  RiSearchLine, RiAddLine, RiCloseLine, RiMenuLine,
  RiSendPlaneFill, RiRobot2Line, RiUserLine,
  RiArrowRightSLine, RiArrowDownSLine,
  RiCheckboxCircleLine, RiAlertLine, RiInformationLine,
  RiToolsLine, RiTeamLine, RiTimeLine
} from 'react-icons/ri'
import { HiOutlineSparkles } from 'react-icons/hi'
import { FiExternalLink, FiEdit2, FiTrash2 } from 'react-icons/fi'

// ─── Constants ──────────────────────────────────────────────
const MANAGER_AGENT_ID = '698a4f9437781141a9df0faf'
const LYZR_API_KEY = process.env.NEXT_PUBLIC_LYZR_API_KEY || ''

const SUB_AGENTS = [
  { id: '698a4f1bf9142485597e0b64', name: 'Tool Discovery Agent', purpose: 'Discovers and catalogs internal tools' },
  { id: '698a4f40a8f9f9b852ec7a74', name: 'Usage Analytics Agent', purpose: 'Analyzes tool usage patterns and metrics' },
  { id: '698a4f688b5fe1e27d2e9579', name: 'Release Testing Agent', purpose: 'Generates test plans for releases' },
]

type ScreenKey = 'dashboard' | 'catalog' | 'release' | 'admin'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  items?: any[]
  data?: any
  timestamp: string
}

interface ActivityEvent {
  id: string
  action: string
  tool: string
  user: string
  time: string
  type: 'added' | 'updated' | 'usage' | 'alert' | 'review'
}

interface ToolItem {
  id: string
  name: string
  description: string
  category: string
  owner: string
  status: 'Active' | 'Beta' | 'Deprecated'
  usagePercent: number
  lastUpdated: string
  docs: string
  dependencies: string[]
}

interface TestPlanItem {
  test_name: string
  category: string
  priority: string
  description: string
  estimated_time: string
  prerequisites: string
  rationale: string
  checked: boolean
}

interface OwnerItem {
  name: string
  team: string
  toolCount: number
}

// ─── Sample Data ──────────────────────────────────────────
const SAMPLE_ACTIVITIES: ActivityEvent[] = [
  { id: '1', action: 'New tool added', tool: 'APITestPro v3.2', user: 'Sarah Chen', time: '12 min ago', type: 'added' },
  { id: '2', action: 'Usage spike detected', tool: 'LogStreamer', user: 'System', time: '28 min ago', type: 'usage' },
  { id: '3', action: 'Status changed to Beta', tool: 'SecVault', user: 'Marcus Kim', time: '1 hr ago', type: 'updated' },
  { id: '4', action: 'Review requested', tool: 'DataPipeline CLI', user: 'Alex Rivera', time: '2 hr ago', type: 'review' },
  { id: '5', action: 'Deprecated notice', tool: 'OldMonitor v1', user: 'Ops Team', time: '3 hr ago', type: 'alert' },
  { id: '6', action: 'Documentation updated', tool: 'RESTRunner', user: 'Jamie Park', time: '4 hr ago', type: 'updated' },
  { id: '7', action: 'New version released', tool: 'CI Builder', user: 'DevOps', time: '5 hr ago', type: 'added' },
  { id: '8', action: 'Access request approved', tool: 'APIWatcher', user: 'Lisa Wong', time: '6 hr ago', type: 'review' },
]

const SAMPLE_TOOLS: ToolItem[] = [
  { id: '1', name: 'APITestPro', description: 'Automated API endpoint testing with scripting, assertions, and scheduled runs. Supports REST, GraphQL, SOAP.', category: 'API Testing', owner: 'QA Automation Team', status: 'Active', usagePercent: 87, lastUpdated: '2025-02-01', docs: 'https://docs.internal/apitestpro', dependencies: ['Node.js', 'Docker'] },
  { id: '2', name: 'APIWatcher', description: 'Real-time API monitoring for uptime, health checks, and performance metrics with Slack/email alerts.', category: 'Monitoring', owner: 'Platform Reliability', status: 'Active', usagePercent: 72, lastUpdated: '2025-01-28', docs: 'https://docs.internal/apiwatcher', dependencies: ['Prometheus', 'Grafana'] },
  { id: '3', name: 'APIMon', description: 'Combines basic API test scenarios with continuous endpoint monitoring and SLA tracking.', category: 'Monitoring', owner: 'Infra Tools Team', status: 'Active', usagePercent: 55, lastUpdated: '2025-01-15', docs: 'https://docs.internal/apimon', dependencies: ['Redis'] },
  { id: '4', name: 'RESTRunner', description: 'CLI-based REST API test runner with YAML/JSON-driven test definitions. CI/CD friendly.', category: 'API Testing', owner: 'QA Automation Team', status: 'Active', usagePercent: 68, lastUpdated: '2025-02-05', docs: 'https://docs.internal/restrunner', dependencies: ['Go', 'YAML'] },
  { id: '5', name: 'CI Builder', description: 'Internal CI/CD pipeline builder with template-based configuration and multi-environment support.', category: 'CI/CD', owner: 'DevOps Team', status: 'Active', usagePercent: 91, lastUpdated: '2025-02-08', docs: 'https://docs.internal/cibuilder', dependencies: ['Jenkins', 'Docker'] },
  { id: '6', name: 'LogStreamer', description: 'Centralized log aggregation and streaming service with real-time search and alerting.', category: 'Monitoring', owner: 'Platform Reliability', status: 'Active', usagePercent: 78, lastUpdated: '2025-01-20', docs: 'https://docs.internal/logstreamer', dependencies: ['Elasticsearch', 'Kafka'] },
  { id: '7', name: 'SecVault', description: 'Secrets management and credential rotation tool with audit logging and access controls.', category: 'Security', owner: 'Security Team', status: 'Beta', usagePercent: 34, lastUpdated: '2025-02-06', docs: 'https://docs.internal/secvault', dependencies: ['Vault', 'PKI'] },
  { id: '8', name: 'DataPipeline CLI', description: 'CLI for building and managing ETL data pipelines with schema validation and monitoring.', category: 'Data', owner: 'Data Engineering', status: 'Active', usagePercent: 62, lastUpdated: '2025-01-22', docs: 'https://docs.internal/datapipeline', dependencies: ['Python', 'Airflow'] },
  { id: '9', name: 'DeployGuard', description: 'Deployment safety checker that validates configs, runs canary checks, and manages rollbacks.', category: 'DevOps', owner: 'DevOps Team', status: 'Active', usagePercent: 45, lastUpdated: '2025-01-30', docs: 'https://docs.internal/deployguard', dependencies: ['Kubernetes', 'Helm'] },
  { id: '10', name: 'ScannerX', description: 'Automated security vulnerability scanner for codebases and container images.', category: 'Security', owner: 'Security Team', status: 'Active', usagePercent: 58, lastUpdated: '2025-02-03', docs: 'https://docs.internal/scannerx', dependencies: ['Trivy', 'SonarQube'] },
  { id: '11', name: 'OldMonitor v1', description: 'Legacy monitoring dashboard. Scheduled for EOL. Migrate to APIWatcher or LogStreamer.', category: 'Monitoring', owner: 'Infra Tools Team', status: 'Deprecated', usagePercent: 12, lastUpdated: '2024-06-01', docs: 'https://docs.internal/oldmonitor', dependencies: ['Nagios'] },
  { id: '12', name: 'PipeViz', description: 'Pipeline visualization tool for CI/CD workflows with dependency graphs and execution timelines.', category: 'CI/CD', owner: 'DevOps Team', status: 'Beta', usagePercent: 28, lastUpdated: '2025-02-07', docs: 'https://docs.internal/pipeviz', dependencies: ['D3.js', 'React'] },
]

const SAMPLE_OWNERS: OwnerItem[] = [
  { name: 'QA Automation Team', team: 'Engineering', toolCount: 3 },
  { name: 'Platform Reliability', team: 'Infrastructure', toolCount: 2 },
  { name: 'DevOps Team', team: 'Engineering', toolCount: 3 },
  { name: 'Security Team', team: 'Security', toolCount: 2 },
  { name: 'Data Engineering', team: 'Data', toolCount: 1 },
  { name: 'Infra Tools Team', team: 'Infrastructure', toolCount: 2 },
]

// ─── Activity Stream Hook for Manager Agent ─────────────
function generateSessionId(agentId: string): string {
  const ts = Date.now()
  const rand = Math.random().toString(36).substring(2, 10)
  return `session_${agentId.substring(0, 8)}_${ts}_${rand}`
}

interface ActivityStreamEvent {
  type: string
  message?: string
  agent?: string
  timestamp?: string
  data?: any
}

function useActivityStream() {
  const [events, setEvents] = useState<ActivityStreamEvent[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const sessionIdRef = useRef<string>('')

  const connect = useCallback((agentId: string) => {
    const sessionId = generateSessionId(agentId)
    sessionIdRef.current = sessionId

    if (wsRef.current) {
      wsRef.current.close()
    }

    setEvents([])

    try {
      const ws = new WebSocket(`wss://metrics.studio.lyzr.ai/ws/${sessionId}?x-api-key=${LYZR_API_KEY}`)
      wsRef.current = ws

      ws.onopen = () => {
        setIsConnected(true)
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          setEvents(prev => [...prev, {
            type: data?.type || 'info',
            message: data?.message || data?.status || '',
            agent: data?.agent_name || data?.agent || '',
            timestamp: data?.timestamp || '',
            data: data
          }])
        } catch {
          // ignore non-JSON messages
        }
      }

      ws.onerror = () => {
        setIsConnected(false)
      }

      ws.onclose = () => {
        setIsConnected(false)
      }
    } catch {
      // WebSocket connection failed silently
    }

    return sessionId
  }, [])

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    setIsConnected(false)
  }, [])

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [])

  return { events, isConnected, connect, disconnect, sessionId: sessionIdRef.current }
}

// ─── Helper Components ──────────────────────────────────

function ActivityIcon({ type }: { type: string }) {
  switch (type) {
    case 'added': return <RiAddLine className="w-3.5 h-3.5 text-[hsl(var(--chart-2))]" />
    case 'updated': return <RiCheckboxCircleLine className="w-3.5 h-3.5 text-[hsl(var(--chart-1))]" />
    case 'usage': return <RiTimeLine className="w-3.5 h-3.5 text-[hsl(var(--chart-4))]" />
    case 'alert': return <RiAlertLine className="w-3.5 h-3.5 text-[hsl(var(--chart-5))]" />
    case 'review': return <RiInformationLine className="w-3.5 h-3.5 text-[hsl(var(--chart-3))]" />
    default: return <RiToolsLine className="w-3.5 h-3.5 text-muted-foreground" />
  }
}

function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority || '').toLowerCase()
  if (p === 'critical') return <Badge className="bg-[hsl(var(--chart-5))]/20 text-[hsl(var(--chart-5))] border-[hsl(var(--chart-5))]/30 text-[10px] px-1.5 py-0 rounded-sm">Critical</Badge>
  if (p === 'high') return <Badge className="bg-[hsl(var(--chart-4))]/20 text-[hsl(var(--chart-4))] border-[hsl(var(--chart-4))]/30 text-[10px] px-1.5 py-0 rounded-sm">High</Badge>
  if (p === 'medium') return <Badge className="bg-[hsl(var(--chart-3))]/20 text-[hsl(var(--chart-3))] border-[hsl(var(--chart-3))]/30 text-[10px] px-1.5 py-0 rounded-sm">Medium</Badge>
  return <Badge className="bg-[hsl(var(--chart-2))]/20 text-[hsl(var(--chart-2))] border-[hsl(var(--chart-2))]/30 text-[10px] px-1.5 py-0 rounded-sm">Low</Badge>
}

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toLowerCase()
  if (s === 'active') return <Badge className="bg-[hsl(var(--chart-2))]/15 text-[hsl(var(--chart-2))] border-[hsl(var(--chart-2))]/30 text-[10px] px-1.5 py-0 rounded-sm">Active</Badge>
  if (s === 'beta') return <Badge className="bg-[hsl(var(--chart-4))]/15 text-[hsl(var(--chart-4))] border-[hsl(var(--chart-4))]/30 text-[10px] px-1.5 py-0 rounded-sm">Beta</Badge>
  return <Badge className="bg-[hsl(var(--chart-5))]/15 text-[hsl(var(--chart-5))] border-[hsl(var(--chart-5))]/30 text-[10px] px-1.5 py-0 rounded-sm">Deprecated</Badge>
}

function SourceAgentBadge({ agent }: { agent: string }) {
  return <Badge variant="outline" className="text-[10px] px-1.5 py-0 rounded-sm border-[hsl(var(--chart-1))]/40 text-[hsl(var(--chart-1))]">{agent || 'Unknown'}</Badge>
}

function MetricCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <Card className="border border-border rounded-sm bg-card">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">{label}</p>
            <p className="text-2xl font-semibold mt-0.5" style={{ color }}>{value}</p>
          </div>
          <div className="w-8 h-8 rounded-sm flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
            <RiToolsLine className="w-4 h-4" style={{ color }} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Activity Panel ────────────────────────────────────
function ActivityPanel({ events, isConnected }: { events: ActivityStreamEvent[]; isConnected: boolean }) {
  if (events.length === 0 && !isConnected) return null

  return (
    <div className="mt-2 border border-border rounded-sm bg-secondary/30 p-2">
      <div className="flex items-center gap-2 mb-1.5">
        <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-[hsl(var(--chart-2))] animate-pulse' : 'bg-muted-foreground'}`} />
        <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">Agent Activity</span>
      </div>
      <div className="space-y-1 max-h-32 overflow-y-auto">
        {events.map((ev, i) => (
          <div key={i} className="flex items-start gap-2 text-[11px]">
            <HiOutlineSparkles className="w-3 h-3 text-[hsl(var(--chart-1))] mt-0.5 flex-shrink-0" />
            <span className="text-muted-foreground">
              {ev.agent ? <span className="text-[hsl(var(--chart-1))]">[{ev.agent}]</span> : null}
              {' '}{ev.message || ev.type}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Sidebar ────────────────────────────────────────────
function Sidebar({ activeScreen, onNavigate, collapsed, onToggle }: {
  activeScreen: ScreenKey
  onNavigate: (s: ScreenKey) => void
  collapsed: boolean
  onToggle: () => void
}) {
  const navItems: { key: ScreenKey; label: string; icon: React.ReactNode }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: <RiDashboardLine className="w-4 h-4" /> },
    { key: 'catalog', label: 'Tool Catalog', icon: <RiAppsLine className="w-4 h-4" /> },
    { key: 'release', label: 'Release Center', icon: <RiRocketLine className="w-4 h-4" /> },
    { key: 'admin', label: 'Admin Portal', icon: <RiSettings3Line className="w-4 h-4" /> },
  ]

  return (
    <div className={`h-screen bg-[hsl(var(--sidebar-background))] border-r border-[hsl(var(--sidebar-border))] flex flex-col transition-all duration-200 ${collapsed ? 'w-12' : 'w-48'}`}>
      <div className="p-2 flex items-center gap-2 border-b border-[hsl(var(--sidebar-border))]">
        <button onClick={onToggle} className="p-1 rounded-sm hover:bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-foreground))]">
          <RiMenuLine className="w-4 h-4" />
        </button>
        {!collapsed && <span className="text-sm font-semibold text-[hsl(var(--sidebar-foreground))] truncate">Tooling Ecosystem</span>}
      </div>
      <nav className="flex-1 py-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => onNavigate(item.key)}
            className={`w-full flex items-center gap-2 px-2.5 py-2 text-sm transition-colors ${activeScreen === item.key ? 'bg-[hsl(var(--sidebar-primary))]/15 text-[hsl(var(--sidebar-primary))] border-r-2 border-[hsl(var(--sidebar-primary))]' : 'text-[hsl(var(--sidebar-foreground))] hover:bg-[hsl(var(--sidebar-accent))]'}`}
          >
            {item.icon}
            {!collapsed && <span className="truncate">{item.label}</span>}
          </button>
        ))}
      </nav>
      {!collapsed && (
        <div className="p-2 border-t border-[hsl(var(--sidebar-border))]">
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mb-1.5">Agents</div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-[10px] text-[hsl(var(--sidebar-foreground))]">
              <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--chart-2))]" />
              <span className="truncate">Manager</span>
            </div>
            {SUB_AGENTS.map((a) => (
              <div key={a.id} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                <span className="truncate">{a.name.replace(' Agent', '')}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Header ─────────────────────────────────────────────
function Header({ onOpenChat, globalSearch, onGlobalSearch }: {
  onOpenChat: () => void
  globalSearch: string
  onGlobalSearch: (v: string) => void
}) {
  return (
    <header className="h-10 bg-card border-b border-border flex items-center px-3 gap-3">
      <div className="flex-1 flex items-center gap-2">
        <RiSearchLine className="w-3.5 h-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search tools, releases, docs..."
          value={globalSearch}
          onChange={(e) => onGlobalSearch(e.target.value)}
          className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none flex-1"
        />
      </div>
      <button onClick={onOpenChat} className="flex items-center gap-1.5 px-2 py-1 rounded-sm bg-primary/10 hover:bg-primary/20 text-primary text-xs transition-colors">
        <HiOutlineSparkles className="w-3.5 h-3.5" />
        <span>AI Assistant</span>
      </button>
      <div className="w-6 h-6 rounded-sm bg-secondary flex items-center justify-center">
        <RiUserLine className="w-3.5 h-3.5 text-muted-foreground" />
      </div>
    </header>
  )
}

// ─── AI Chat Modal ──────────────────────────────────────
function AIChatModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [expandedItems, setExpandedItems] = useState<Record<number, boolean>>({})
  const { events: activityEvents, isConnected: activityConnected, connect: connectActivity, disconnect: disconnectActivity } = useActivityStream()

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, activityEvents])

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')

    const now = new Date()
    const ts = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`

    setMessages(prev => [...prev, { role: 'user', content: userMsg, timestamp: ts }])
    setLoading(true)

    const sessionId = connectActivity(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(userMsg, MANAGER_AGENT_ID, { session_id: sessionId })

      if (result.success) {
        const response = result?.response
        const summary = response?.result?.summary || response?.message || 'Response received.'
        const items = Array.isArray(response?.result?.items) ? response.result.items : []
        const data = response?.result?.data || {}

        setMessages(prev => [...prev, { role: 'assistant', content: summary, items, data, timestamp: ts }])
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: result?.error || 'An error occurred. Please try again.', timestamp: ts }])
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Network error. Please try again.', timestamp: ts }])
    } finally {
      setLoading(false)
      disconnectActivity()
    }
  }

  const toggleExpand = (idx: number) => {
    setExpandedItems(prev => ({ ...prev, [idx]: !prev[idx] }))
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="flex-1 bg-black/40" onClick={onClose} />
      <div className="w-[420px] bg-card border-l border-border flex flex-col h-full">
        <div className="flex items-center justify-between px-3 py-2 border-b border-border">
          <div className="flex items-center gap-2">
            <RiRobot2Line className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold">Tooling Ecosystem AI</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-sm hover:bg-secondary">
            <RiCloseLine className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
          {messages.length === 0 && (
            <div className="text-center py-8">
              <RiRobot2Line className="w-8 h-8 text-primary/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Ask about tools, usage analytics, or release planning.</p>
              <p className="text-[11px] text-muted-foreground/60 mt-1">The Manager agent orchestrates sub-agents to find answers.</p>
            </div>
          )}

          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] rounded-sm p-2 ${msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
                <p className="text-xs whitespace-pre-wrap">{msg.content}</p>

                {msg.role === 'assistant' && msg.data && (
                  <div className="mt-2 space-y-1">
                    {msg.data.agents_consulted && (
                      <div className="text-[10px] text-muted-foreground">
                        <span className="font-medium">Agents consulted:</span> {msg.data.agents_consulted}
                      </div>
                    )}
                    {msg.data.cross_cutting_insights && (
                      <div className="text-[10px] text-muted-foreground mt-1">
                        <span className="font-medium">Insights:</span> {msg.data.cross_cutting_insights}
                      </div>
                    )}
                    {msg.data.next_steps && (
                      <div className="text-[10px] text-muted-foreground mt-1">
                        <span className="font-medium">Next steps:</span> {msg.data.next_steps}
                      </div>
                    )}
                  </div>
                )}

                {msg.role === 'assistant' && Array.isArray(msg.items) && msg.items.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {msg.items.map((item: any, j: number) => (
                      <div key={j} className="border border-border rounded-sm bg-card p-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <SourceAgentBadge agent={item?.source_agent || ''} />
                          <PriorityBadge priority={item?.priority || ''} />
                          <button onClick={() => toggleExpand(i * 100 + j)} className="ml-auto p-0.5 hover:bg-secondary rounded-sm">
                            {expandedItems[i * 100 + j] ? <RiArrowDownSLine className="w-3 h-3" /> : <RiArrowRightSLine className="w-3 h-3" />}
                          </button>
                        </div>
                        <p className="text-[11px] mt-1 text-foreground">{item?.finding || ''}</p>
                        {expandedItems[i * 100 + j] && item?.details && (
                          <p className="text-[10px] mt-1 text-muted-foreground border-t border-border pt-1">{item.details}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="text-[9px] text-muted-foreground/50 mt-1 text-right">{msg.timestamp}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-secondary rounded-sm p-2">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: '200ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" style={{ animationDelay: '400ms' }} />
                  <span className="text-[10px] text-muted-foreground ml-1">Processing...</span>
                </div>
                <ActivityPanel events={activityEvents} isConnected={activityConnected} />
              </div>
            </div>
          )}
        </div>

        <div className="p-2 border-t border-border">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSend() }}
              placeholder="Ask about tools, usage, releases..."
              className="flex-1 bg-input border border-border rounded-sm px-2 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-ring"
              disabled={loading}
            />
            <Button size="sm" onClick={handleSend} disabled={loading || !input.trim()} className="rounded-sm px-2 h-7">
              <RiSendPlaneFill className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Dashboard Screen ───────────────────────────────────
function DashboardScreen({ showSample, onOpenChat }: { showSample: boolean; onOpenChat: () => void }) {
  const activities = showSample ? SAMPLE_ACTIVITIES : []

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Dashboard</h2>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <MetricCard label="Total Tools" value={showSample ? 47 : 0} color="hsl(220, 80%, 60%)" />
        <MetricCard label="Active Users This Week" value={showSample ? 312 : 0} color="hsl(160, 70%, 50%)" />
        <MetricCard label="Pending Reviews" value={showSample ? 8 : 0} color="hsl(35, 85%, 55%)" />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <Card className="border border-border rounded-sm bg-card">
            <CardHeader className="p-2 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0">
              {activities.length === 0 ? (
                <div className="text-center py-6">
                  <RiTimeLine className="w-6 h-6 text-muted-foreground/30 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">No recent activity. Enable sample data to see examples.</p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {activities.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-2 px-1.5 py-1 hover:bg-secondary/50 rounded-sm transition-colors">
                      <ActivityIcon type={ev.type} />
                      <div className="flex-1 min-w-0">
                        <span className="text-xs text-foreground">{ev.action}</span>
                        <span className="text-[11px] text-primary ml-1">{ev.tool}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">{ev.user}</span>
                      <span className="text-[10px] text-muted-foreground/60 whitespace-nowrap">{ev.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-2">
          <Card className="border border-border rounded-sm bg-card">
            <CardHeader className="p-2 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0 space-y-1">
              <button className="w-full flex items-center gap-2 px-2 py-1.5 rounded-sm bg-primary/10 hover:bg-primary/20 text-primary text-xs transition-colors">
                <RiAddLine className="w-3.5 h-3.5" />
                <span>Add Tool</span>
              </button>
              <button className="w-full flex items-center gap-2 px-2 py-1.5 rounded-sm bg-secondary hover:bg-secondary/80 text-secondary-foreground text-xs transition-colors">
                <RiToolsLine className="w-3.5 h-3.5" />
                <span>Request Access</span>
              </button>
              <button className="w-full flex items-center gap-2 px-2 py-1.5 rounded-sm bg-secondary hover:bg-secondary/80 text-secondary-foreground text-xs transition-colors">
                <RiAppsLine className="w-3.5 h-3.5" />
                <span>My Tools</span>
              </button>
            </CardContent>
          </Card>

          <Card className="border border-border rounded-sm bg-card">
            <CardHeader className="p-2 pb-1">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Agent Status</CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--chart-2))]" />
                <span className="text-[11px] text-foreground">Ecosystem Manager</span>
                <Badge variant="outline" className="ml-auto text-[9px] px-1 py-0 rounded-sm">Main</Badge>
              </div>
              {SUB_AGENTS.map(a => (
                <div key={a.id} className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50" />
                  <span className="text-[11px] text-muted-foreground truncate">{a.name}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ─── Tool Catalog Screen ────────────────────────────────
function ToolCatalogScreen({ showSample }: { showSample: boolean }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [owner, setOwner] = useState('all')
  const [status, setStatus] = useState('all')
  const [selectedTool, setSelectedTool] = useState<ToolItem | null>(null)

  const tools = showSample ? SAMPLE_TOOLS : []

  const categories = ['all', 'API Testing', 'Monitoring', 'DevOps', 'Data', 'Security', 'CI/CD']
  const owners = ['all', ...Array.from(new Set(SAMPLE_TOOLS.map(t => t.owner)))]
  const statuses = ['all', 'Active', 'Beta', 'Deprecated']

  const filtered = tools.filter(t => {
    const matchSearch = search === '' || t.name.toLowerCase().includes(search.toLowerCase()) || t.description.toLowerCase().includes(search.toLowerCase())
    const matchCat = category === 'all' || t.category === category
    const matchOwner = owner === 'all' || t.owner === owner
    const matchStatus = status === 'all' || t.status === status
    return matchSearch && matchCat && matchOwner && matchStatus
  })

  return (
    <div className="p-3 flex gap-3 h-[calc(100vh-40px)]">
      {/* Filter Sidebar */}
      <div className="w-44 flex-shrink-0 space-y-2">
        <Card className="border border-border rounded-sm bg-card">
          <CardHeader className="p-2 pb-1">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Filters</CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0 space-y-2">
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-7 text-xs rounded-sm mt-0.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-sm">
                  {categories.map(c => (
                    <SelectItem key={c} value={c} className="text-xs">{c === 'all' ? 'All Categories' : c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase">Owner</Label>
              <Select value={owner} onValueChange={setOwner}>
                <SelectTrigger className="h-7 text-xs rounded-sm mt-0.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-sm">
                  {owners.map(o => (
                    <SelectItem key={o} value={o} className="text-xs">{o === 'all' ? 'All Owners' : o}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-7 text-xs rounded-sm mt-0.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-sm">
                  {statuses.map(s => (
                    <SelectItem key={s} value={s} className="text-xs">{s === 'all' ? 'All Statuses' : s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <div className="text-[10px] text-muted-foreground">
              {filtered.length} tool{filtered.length !== 1 ? 's' : ''} found
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1 flex items-center gap-2 bg-input border border-border rounded-sm px-2 py-1">
            <RiSearchLine className="w-3.5 h-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tools..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-xs text-foreground placeholder:text-muted-foreground outline-none flex-1"
            />
          </div>
        </div>

        {!showSample ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <RiAppsLine className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Enable sample data to browse the tool catalog.</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Or use the AI assistant to discover tools.</p>
            </div>
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <div className="grid grid-cols-3 gap-2">
              {filtered.map(tool => (
                <Card
                  key={tool.id}
                  className="border border-border rounded-sm bg-card hover:border-primary/40 cursor-pointer transition-colors"
                  onClick={() => setSelectedTool(tool)}
                >
                  <CardContent className="p-2">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className="text-xs font-semibold text-foreground truncate">{tool.name}</h3>
                      <StatusBadge status={tool.status} />
                    </div>
                    <p className="text-[10px] text-muted-foreground line-clamp-2 mb-1.5">{tool.description}</p>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Badge variant="outline" className="text-[9px] px-1 py-0 rounded-sm">{tool.category}</Badge>
                      <span className="text-[9px] text-muted-foreground truncate">{tool.owner}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="flex-1 h-1 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${tool.usagePercent}%`,
                            backgroundColor: tool.usagePercent > 70 ? 'hsl(160, 70%, 50%)' : tool.usagePercent > 40 ? 'hsl(220, 80%, 60%)' : 'hsl(35, 85%, 55%)'
                          }}
                        />
                      </div>
                      <span className="text-[9px] text-muted-foreground">{tool.usagePercent}%</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      {/* Detail Drawer */}
      {selectedTool && (
        <div className="w-72 flex-shrink-0 border-l border-border bg-card overflow-y-auto">
          <div className="p-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold">{selectedTool.name}</h3>
              <button onClick={() => setSelectedTool(null)} className="p-0.5 rounded-sm hover:bg-secondary">
                <RiCloseLine className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
            <StatusBadge status={selectedTool.status} />
            <p className="text-xs text-muted-foreground mt-2">{selectedTool.description}</p>

            <Separator className="my-2" />

            <div className="space-y-2">
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Category</span>
                <p className="text-xs">{selectedTool.category}</p>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Owner</span>
                <p className="text-xs">{selectedTool.owner}</p>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Last Updated</span>
                <p className="text-xs">{selectedTool.lastUpdated}</p>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Usage</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${selectedTool.usagePercent}%` }} />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{selectedTool.usagePercent}%</span>
                </div>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Dependencies</span>
                <div className="flex flex-wrap gap-1 mt-0.5">
                  {Array.isArray(selectedTool.dependencies) && selectedTool.dependencies.map(dep => (
                    <Badge key={dep} variant="outline" className="text-[9px] px-1 py-0 rounded-sm">{dep}</Badge>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-[10px] text-muted-foreground uppercase font-medium">Documentation</span>
                <a className="flex items-center gap-1 text-xs text-primary hover:underline mt-0.5">
                  <FiExternalLink className="w-3 h-3" />
                  <span>View Docs</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Release Center Screen ──────────────────────────────
function ReleaseCenterScreen({ showSample }: { showSample: boolean }) {
  const [releaseName, setReleaseName] = useState(showSample ? 'API Gateway v2.1' : '')
  const [components, setComponents] = useState<string[]>(showSample ? ['Authentication Module', 'User Dashboard', 'API Router'] : [])
  const [changeSummary, setChangeSummary] = useState(showSample ? 'Update authentication flows, redesign dashboard widgets, add new API routing rules with rate limiting.' : '')
  const [testPlan, setTestPlan] = useState<TestPlanItem[]>([])
  const [testPlanMeta, setTestPlanMeta] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({ 'Smoke': true, 'Integration': true, 'Regression': true, 'Performance': true })
  const { events: activityEvents, isConnected: activityConnected, connect: connectActivity, disconnect: disconnectActivity } = useActivityStream()

  const allComponents = ['Authentication Module', 'User Dashboard', 'API Router', 'Database Layer', 'Notification Service', 'Billing Module', 'Search Engine', 'File Storage']

  const toggleComponent = (comp: string) => {
    setComponents(prev => prev.includes(comp) ? prev.filter(c => c !== comp) : [...prev, comp])
  }

  const handleGenerateTestPlan = async () => {
    if (!releaseName.trim()) return
    setLoading(true)

    const message = `Generate a test plan for a release with the following scope: ${releaseName}, affected components: ${components.join(', ')}, changes: ${changeSummary}`

    const sessionId = connectActivity(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID, { session_id: sessionId })

      if (result.success) {
        const items = Array.isArray(result?.response?.result?.items) ? result.response.result.items : []
        const data = result?.response?.result?.data || {}

        const planItems: TestPlanItem[] = items.map((item: any) => ({
          test_name: item?.test_name || item?.finding || 'Unnamed test',
          category: item?.category || 'General',
          priority: item?.priority || 'Medium',
          description: item?.description || item?.details || '',
          estimated_time: item?.estimated_time || 'N/A',
          prerequisites: item?.prerequisites || '',
          rationale: item?.rationale || '',
          checked: false,
        }))

        setTestPlan(planItems)
        setTestPlanMeta(data)
      }
    } catch {
      // handle silently
    } finally {
      setLoading(false)
      disconnectActivity()
    }
  }

  const toggleTest = (idx: number) => {
    setTestPlan(prev => prev.map((t, i) => i === idx ? { ...t, checked: !t.checked } : t))
  }

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }))
  }

  const groupedTests: Record<string, TestPlanItem[]> = {}
  testPlan.forEach((t, i) => {
    const cat = t.category || 'General'
    if (!groupedTests[cat]) groupedTests[cat] = []
    groupedTests[cat].push({ ...t, checked: testPlan[i]?.checked || false })
  })

  // We need to track the original index for toggling
  const getOriginalIndex = (cat: string, catIdx: number): number => {
    let count = 0
    for (let i = 0; i < testPlan.length; i++) {
      if ((testPlan[i]?.category || 'General') === cat) {
        if (count === catIdx) return i
        count++
      }
    }
    return 0
  }

  return (
    <div className="p-3 space-y-3">
      <h2 className="text-base font-semibold">Release Center</h2>

      <div className="grid grid-cols-2 gap-3">
        <Card className="border border-border rounded-sm bg-card">
          <CardHeader className="p-2 pb-1">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Release Scope</CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0 space-y-2">
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase">Release Name</Label>
              <Input
                value={releaseName}
                onChange={(e) => setReleaseName(e.target.value)}
                placeholder="e.g., API Gateway v2.1"
                className="h-7 text-xs rounded-sm mt-0.5"
              />
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase">Affected Components</Label>
              <div className="grid grid-cols-2 gap-1 mt-0.5">
                {allComponents.map(comp => (
                  <label key={comp} className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={components.includes(comp)}
                      onChange={() => toggleComponent(comp)}
                      className="w-3 h-3 rounded-sm border border-border accent-[hsl(var(--primary))]"
                    />
                    <span className="text-foreground">{comp}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <Label className="text-[10px] text-muted-foreground uppercase">Change Summary</Label>
              <Textarea
                value={changeSummary}
                onChange={(e) => setChangeSummary(e.target.value)}
                placeholder="Describe the changes in this release..."
                className="text-xs rounded-sm mt-0.5 min-h-[60px] resize-none"
              />
            </div>
            <Button
              onClick={handleGenerateTestPlan}
              disabled={loading || !releaseName.trim()}
              className="w-full h-7 text-xs rounded-sm"
            >
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <div className="w-3 h-3 border border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Generating...
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <HiOutlineSparkles className="w-3.5 h-3.5" />
                  Generate Test Plan
                </span>
              )}
            </Button>

            {loading && <ActivityPanel events={activityEvents} isConnected={activityConnected} />}
          </CardContent>
        </Card>

        <Card className="border border-border rounded-sm bg-card">
          <CardHeader className="p-2 pb-1">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Test Plan Output
              {testPlan.length > 0 && (
                <span className="ml-2 text-[10px] text-muted-foreground font-normal">
                  {testPlan.filter(t => t.checked).length}/{testPlan.length} checked
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0">
            {testPlan.length === 0 ? (
              <div className="text-center py-8">
                <RiRocketLine className="w-6 h-6 text-muted-foreground/30 mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">
                  {loading ? 'Generating test plan...' : 'Define release scope and generate a test plan.'}
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[360px]">
                {testPlanMeta && (
                  <div className="mb-2 p-1.5 bg-secondary/50 rounded-sm text-[10px] text-muted-foreground space-y-0.5">
                    {testPlanMeta.total_tests_proposed && <div><span className="font-medium">Tests:</span> {testPlanMeta.total_tests_proposed}</div>}
                    {testPlanMeta.estimated_effort && <div><span className="font-medium">Effort:</span> {testPlanMeta.estimated_effort}</div>}
                    {testPlanMeta.risk_level && <div><span className="font-medium">Risk:</span> {testPlanMeta.risk_level}</div>}
                  </div>
                )}
                <div className="space-y-1">
                  {Object.entries(groupedTests).map(([cat, tests]) => (
                    <div key={cat} className="border border-border rounded-sm">
                      <button
                        onClick={() => toggleCategory(cat)}
                        className="w-full flex items-center gap-1.5 px-2 py-1 bg-secondary/30 hover:bg-secondary/50 transition-colors"
                      >
                        {expandedCategories[cat] ? <RiArrowDownSLine className="w-3.5 h-3.5" /> : <RiArrowRightSLine className="w-3.5 h-3.5" />}
                        <span className="text-[11px] font-semibold">{cat}</span>
                        <Badge variant="outline" className="ml-auto text-[9px] px-1 py-0 rounded-sm">{tests.length}</Badge>
                      </button>
                      {expandedCategories[cat] && (
                        <div className="divide-y divide-border">
                          {tests.map((test, j) => {
                            const origIdx = getOriginalIndex(cat, j)
                            return (
                              <div key={j} className="px-2 py-1 hover:bg-secondary/20 transition-colors">
                                <div className="flex items-start gap-1.5">
                                  <input
                                    type="checkbox"
                                    checked={testPlan[origIdx]?.checked || false}
                                    onChange={() => toggleTest(origIdx)}
                                    className="w-3 h-3 mt-0.5 rounded-sm border border-border accent-[hsl(var(--primary))]"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className={`text-[11px] font-medium ${testPlan[origIdx]?.checked ? 'line-through text-muted-foreground' : 'text-foreground'}`}>{test.test_name}</span>
                                      <PriorityBadge priority={test.priority} />
                                    </div>
                                    <p className="text-[10px] text-muted-foreground mt-0.5">{test.description}</p>
                                    <div className="flex items-center gap-2 mt-0.5 text-[9px] text-muted-foreground/70">
                                      <span>Est: {test.estimated_time}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ─── Admin Portal Screen ────────────────────────────────
function AdminPortalScreen({ showSample }: { showSample: boolean }) {
  const tools = showSample ? SAMPLE_TOOLS : []
  const owners = showSample ? SAMPLE_OWNERS : []

  return (
    <div className="p-3 space-y-3">
      <h2 className="text-base font-semibold">Admin Portal</h2>

      <Tabs defaultValue="tools" className="w-full">
        <TabsList className="h-7 rounded-sm bg-secondary">
          <TabsTrigger value="tools" className="text-xs rounded-sm h-5 px-3">Tools</TabsTrigger>
          <TabsTrigger value="owners" className="text-xs rounded-sm h-5 px-3">Owners</TabsTrigger>
          <TabsTrigger value="settings" className="text-xs rounded-sm h-5 px-3">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="tools" className="mt-2">
          <Card className="border border-border rounded-sm bg-card">
            <CardContent className="p-0">
              {tools.length === 0 ? (
                <div className="text-center py-8">
                  <RiSettings3Line className="w-6 h-6 text-muted-foreground/30 mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Enable sample data to manage tools.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border bg-secondary/30">
                        <th className="text-left p-2 font-medium text-muted-foreground text-[10px] uppercase">Name</th>
                        <th className="text-left p-2 font-medium text-muted-foreground text-[10px] uppercase">Category</th>
                        <th className="text-left p-2 font-medium text-muted-foreground text-[10px] uppercase">Owner</th>
                        <th className="text-left p-2 font-medium text-muted-foreground text-[10px] uppercase">Status</th>
                        <th className="text-left p-2 font-medium text-muted-foreground text-[10px] uppercase">Updated</th>
                        <th className="text-right p-2 font-medium text-muted-foreground text-[10px] uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tools.map(tool => (
                        <tr key={tool.id} className="hover:bg-secondary/20 transition-colors">
                          <td className="p-2 font-medium text-foreground">{tool.name}</td>
                          <td className="p-2 text-muted-foreground">{tool.category}</td>
                          <td className="p-2 text-muted-foreground">{tool.owner}</td>
                          <td className="p-2"><StatusBadge status={tool.status} /></td>
                          <td className="p-2 text-muted-foreground">{tool.lastUpdated}</td>
                          <td className="p-2 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button className="p-1 rounded-sm hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                                <FiEdit2 className="w-3 h-3" />
                              </button>
                              <button className="p-1 rounded-sm hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                                <FiTrash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="owners" className="mt-2">
          {owners.length === 0 ? (
            <div className="text-center py-8">
              <RiTeamLine className="w-6 h-6 text-muted-foreground/30 mx-auto mb-1" />
              <p className="text-xs text-muted-foreground">Enable sample data to view owners.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {owners.map(ow => (
                <Card key={ow.name} className="border border-border rounded-sm bg-card">
                  <CardContent className="p-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-sm bg-primary/15 flex items-center justify-center">
                        <RiTeamLine className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{ow.name}</p>
                        <p className="text-[10px] text-muted-foreground">{ow.team}</p>
                      </div>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground">Assigned Tools</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 rounded-sm">{ow.toolCount}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="settings" className="mt-2">
          <Card className="border border-border rounded-sm bg-card">
            <CardHeader className="p-2 pb-1">
              <CardTitle className="text-xs font-semibold">Platform Configuration</CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground">Auto-discovery</p>
                  <p className="text-[10px] text-muted-foreground">Automatically detect new tools in repos</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground">Usage Telemetry</p>
                  <p className="text-[10px] text-muted-foreground">Collect anonymous usage metrics</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground">Deprecation Warnings</p>
                  <p className="text-[10px] text-muted-foreground">Alert owners before tool deprecation</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-foreground">Review Requirement</p>
                  <p className="text-[10px] text-muted-foreground">Require review before publishing new tools</p>
                </div>
                <Switch />
              </div>
              <Separator />
              <div>
                <Label className="text-[10px] text-muted-foreground uppercase">Default Access Level</Label>
                <Select defaultValue="team">
                  <SelectTrigger className="h-7 text-xs rounded-sm mt-0.5 w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-sm">
                    <SelectItem value="public" className="text-xs">Public</SelectItem>
                    <SelectItem value="team" className="text-xs">Team Only</SelectItem>
                    <SelectItem value="private" className="text-xs">Private</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────
export default function Home() {
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [globalSearch, setGlobalSearch] = useState('')

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Sidebar
        activeScreen={activeScreen}
        onNavigate={setActiveScreen}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(p => !p)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onOpenChat={() => setChatOpen(true)}
          globalSearch={globalSearch}
          onGlobalSearch={setGlobalSearch}
        />

        {/* Sample Data Toggle */}
        <div className="flex items-center justify-end gap-2 px-3 py-1.5 border-b border-border bg-card/50">
          <Label htmlFor="sample-toggle" className="text-[10px] text-muted-foreground uppercase tracking-wider cursor-pointer">Sample Data</Label>
          <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
        </div>

        <main className="flex-1 overflow-y-auto">
          {activeScreen === 'dashboard' && <DashboardScreen showSample={showSample} onOpenChat={() => setChatOpen(true)} />}
          {activeScreen === 'catalog' && <ToolCatalogScreen showSample={showSample} />}
          {activeScreen === 'release' && <ReleaseCenterScreen showSample={showSample} />}
          {activeScreen === 'admin' && <AdminPortalScreen showSample={showSample} />}
        </main>
      </div>

      {/* Floating AI Button */}
      <button
        onClick={() => setChatOpen(true)}
        className="fixed bottom-4 right-4 w-10 h-10 rounded-sm bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors z-40"
      >
        <RiRobot2Line className="w-5 h-5" />
      </button>

      <AIChatModal open={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  )
}
