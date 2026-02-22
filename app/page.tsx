'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent, AIAgentResponse } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  HiOutlinePencilAlt,
  HiOutlineSearch,
  HiOutlinePhotograph,
  HiOutlineLightBulb,
  HiOutlineClipboardList,
  HiOutlineStatusOnline,
  HiOutlineChevronDown,
  HiOutlineChevronUp
} from 'react-icons/hi'
import {
  FiCopy,
  FiCheck,
  FiDownload,
  FiRefreshCw,
  FiLoader,
  FiAlertCircle,
  FiTarget,
  FiTrendingUp,
  FiZap,
  FiImage,
  FiFileText
} from 'react-icons/fi'

// ---- Agent IDs ----
const CONTENT_WRITER_AGENT_ID = '699b7428978865675630658d'
const SEO_ANALYSIS_AGENT_ID = '699b7428ca193ecd3fccb7a2'
const GRAPHICS_GENERATOR_AGENT_ID = '699b7429978865675630658f'

// ---- Agent Info ----
const AGENTS = [
  { id: CONTENT_WRITER_AGENT_ID, name: 'Content Writer Agent', purpose: 'Generates blog posts, social media content, ad copy, emails, and landing pages' },
  { id: SEO_ANALYSIS_AGENT_ID, name: 'SEO Analysis Agent', purpose: 'Performs keyword research and content SEO audits' },
  { id: GRAPHICS_GENERATOR_AGENT_ID, name: 'Graphics Generator Agent', purpose: 'Creates marketing graphics and visuals' },
]

// ---- TypeScript Interfaces ----
interface ContentWriterResponse {
  title: string
  content: string
  content_type: string
  word_count: number
  tone: string
  key_highlights: string[]
  suggested_cta: string
}

interface SEOAnalysisResponse {
  analysis_type: string
  primary_keyword: string
  optimization_score: number
  keyword_suggestions: Array<{
    keyword: string
    volume: string
    difficulty: string
  }>
  meta_recommendations: {
    title_tag: string
    meta_description: string
  }
  improvement_tips: string[]
  competitor_insights: string[]
  readability_score: number
}

interface GraphicsResponse {
  image_description: string
  format: string
  style: string
  design_notes: string
}

// ---- Sample Data ----
const SAMPLE_CONTENT: ContentWriterResponse = {
  title: '10 Proven Strategies to Boost Your SaaS Growth in 2025',
  content: '# 10 Proven Strategies to Boost Your SaaS Growth in 2025\n\nThe SaaS landscape is evolving rapidly, and staying ahead requires a data-driven approach combined with creative marketing strategies.\n\n## 1. Leverage Product-Led Growth\n\nProduct-led growth (PLG) has become the gold standard for SaaS companies. By letting your product speak for itself through free trials and freemium models, you can significantly reduce customer acquisition costs.\n\n## 2. Invest in Content Marketing\n\nContent marketing remains one of the most effective channels for SaaS businesses. Focus on creating:\n\n- **Educational blog posts** that address pain points\n- **Case studies** showcasing real results\n- **Video tutorials** for product features\n- **Whitepapers** for thought leadership\n\n## 3. Optimize Your Onboarding Flow\n\nA seamless onboarding experience can improve activation rates by up to 50%. Map out the critical path to value and remove friction points.\n\n## 4. Build Strategic Partnerships\n\nPartner with complementary tools to expand your reach and provide more value to customers.\n\n## 5. Implement Data-Driven Pricing\n\nRegularly review your pricing strategy based on customer usage data and competitive analysis.',
  content_type: 'Blog Post',
  word_count: 1247,
  tone: 'Professional',
  key_highlights: [
    'Product-led growth reduces acquisition costs by 30-50%',
    'Content marketing generates 3x more leads than outbound',
    'Optimized onboarding can improve activation by 50%',
    'Strategic partnerships accelerate market expansion',
    'Data-driven pricing increases revenue per customer'
  ],
  suggested_cta: 'Download our free SaaS Growth Playbook and start implementing these strategies today!'
}

const SAMPLE_SEO: SEOAnalysisResponse = {
  analysis_type: 'Keyword Research',
  primary_keyword: 'saas marketing strategy',
  optimization_score: 78,
  keyword_suggestions: [
    { keyword: 'saas growth hacking', volume: '2,400/mo', difficulty: 'Medium' },
    { keyword: 'b2b saas marketing', volume: '5,100/mo', difficulty: 'High' },
    { keyword: 'saas content marketing', volume: '1,800/mo', difficulty: 'Low' },
    { keyword: 'saas lead generation', volume: '3,200/mo', difficulty: 'Medium' },
    { keyword: 'product led growth strategy', volume: '4,500/mo', difficulty: 'Medium' },
  ],
  meta_recommendations: {
    title_tag: 'SaaS Marketing Strategy: 10 Proven Growth Tactics for 2025 | YourBrand',
    meta_description: 'Discover 10 data-backed SaaS marketing strategies to accelerate growth in 2025. Learn PLG, content marketing, and pricing optimization techniques.'
  },
  improvement_tips: [
    'Add primary keyword in first 100 words of content',
    'Include 3-5 internal links to related content',
    'Add alt text to all images with target keywords',
    'Improve page load speed to under 2 seconds',
    'Add schema markup for better SERP visibility',
    'Include a table of contents for longer articles'
  ],
  competitor_insights: [
    'Top competitors average 2,500+ words for this keyword cluster',
    'Featured snippets are available for 4 related queries',
    'Video content is underrepresented in top 10 results',
    'Most competitors lack comprehensive FAQ sections'
  ],
  readability_score: 72
}

const SAMPLE_GRAPHICS: GraphicsResponse = {
  image_description: 'A modern, gradient-rich Instagram post featuring bold typography with "SaaS Growth 2025" as the headline, surrounded by abstract geometric shapes in purple and blue tones with data visualization elements.',
  format: 'Instagram Post',
  style: 'Modern',
  design_notes: 'The graphic uses a bold purple-to-blue gradient background with clean sans-serif typography. Geometric accents add visual interest while maintaining a professional, tech-forward aesthetic. The composition follows the rule of thirds with the main message centered for maximum impact.'
}

// ---- Markdown Renderer ----
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-foreground/80">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-foreground/80">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-foreground/80 leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Helper Components ----

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }
  return (
    <Button variant="outline" size="sm" onClick={handleCopy} className="gap-1.5 text-xs">
      {copied ? <FiCheck className="h-3.5 w-3.5 text-green-600" /> : <FiCopy className="h-3.5 w-3.5" />}
      {label ?? (copied ? 'Copied' : 'Copy')}
    </Button>
  )
}

function ErrorBanner({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 flex items-start gap-3">
      <FiAlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-destructive">Request Failed</p>
        <p className="text-xs text-muted-foreground mt-1">{message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0 gap-1.5">
        <FiRefreshCw className="h-3.5 w-3.5" />
        Retry
      </Button>
    </div>
  )
}

function ScoreDisplay({ score, label, size }: { score: number; label: string; size?: 'sm' | 'lg' }) {
  const isLarge = size === 'lg'
  const safeScore = typeof score === 'number' ? score : 0
  const color = safeScore >= 80 ? 'text-green-600' : safeScore >= 60 ? 'text-yellow-600' : 'text-red-500'
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`${isLarge ? 'w-24 h-24' : 'w-16 h-16'} rounded-full border-4 border-border bg-card flex items-center justify-center shadow-md`}>
        <span className={`${isLarge ? 'text-2xl' : 'text-lg'} font-bold ${color}`}>{safeScore}</span>
      </div>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  )
}

function SkeletonOutput() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-full" />
      <div className="h-2" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="h-2" />
      <div className="flex gap-3">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-6 w-16" />
      </div>
    </div>
  )
}

function ImageSkeletonOutput() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="w-full aspect-square rounded-lg" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  )
}

// ---- Content Writer Tab ----
function ContentWriterTab({ sampleMode, activeAgentId, setActiveAgentId }: {
  sampleMode: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [contentType, setContentType] = useState('Blog Post')
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Professional')
  const [audience, setAudience] = useState('')
  const [instructions, setInstructions] = useState('')
  const [showInstructions, setShowInstructions] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ContentWriterResponse | null>(null)

  const contentTypes = ['Blog Post', 'Social Media', 'Ad Copy', 'Email', 'Landing Page']
  const tones = ['Professional', 'Casual', 'Witty', 'Persuasive']

  const displayResult = sampleMode && !result ? SAMPLE_CONTENT : result

  const handleGenerate = useCallback(async () => {
    if (!topic.trim()) return
    setLoading(true)
    setError(null)
    setActiveAgentId(CONTENT_WRITER_AGENT_ID)

    const prompt = `Content Type: ${contentType}\nTopic: ${topic}\nTone: ${tone}\nTarget Audience: ${audience || 'General audience'}\n${instructions ? `Additional Instructions: ${instructions}\n` : ''}\nPlease generate comprehensive ${contentType} content about "${topic}" in a ${tone} tone for ${audience || 'a general audience'}.`

    try {
      const res: AIAgentResponse = await callAIAgent(prompt, CONTENT_WRITER_AGENT_ID)
      if (res.success) {
        const data = res?.response?.result as ContentWriterResponse
        setResult({
          title: data?.title ?? 'Untitled',
          content: data?.content ?? '',
          content_type: data?.content_type ?? contentType,
          word_count: typeof data?.word_count === 'number' ? data.word_count : 0,
          tone: data?.tone ?? tone,
          key_highlights: Array.isArray(data?.key_highlights) ? data.key_highlights : [],
          suggested_cta: data?.suggested_cta ?? '',
        })
      } else {
        setError(res?.error ?? 'Failed to generate content. Please try again.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [topic, contentType, tone, audience, instructions, setActiveAgentId])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Input Panel */}
      <div className="lg:col-span-2">
        <Card className="shadow-md">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <HiOutlinePencilAlt className="h-5 w-5 text-primary" />
              Content Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Content Type */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Content Type</Label>
              <div className="flex flex-wrap gap-2">
                {contentTypes.map((ct) => (
                  <button
                    key={ct}
                    onClick={() => setContentType(ct)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${contentType === ct ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/40'}`}
                  >
                    {ct}
                  </button>
                ))}
              </div>
            </div>

            {/* Topic */}
            <div className="space-y-2">
              <Label htmlFor="topic" className="text-sm font-medium">Topic</Label>
              <Input
                id="topic"
                placeholder="Enter your content topic..."
                value={sampleMode && !topic ? 'SaaS Growth Strategies for 2025' : topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>

            {/* Tone */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Tone</Label>
              <div className="flex flex-wrap gap-2">
                {tones.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${tone === t ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/40'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Audience */}
            <div className="space-y-2">
              <Label htmlFor="audience" className="text-sm font-medium">Target Audience</Label>
              <Input
                id="audience"
                placeholder="e.g., SaaS founders and marketing managers"
                value={sampleMode && !audience ? 'SaaS founders and growth marketers' : audience}
                onChange={(e) => setAudience(e.target.value)}
              />
            </div>

            {/* Additional Instructions */}
            <div className="space-y-2">
              <button
                onClick={() => setShowInstructions(!showInstructions)}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {showInstructions ? <HiOutlineChevronUp className="h-4 w-4" /> : <HiOutlineChevronDown className="h-4 w-4" />}
                Additional Instructions
              </button>
              {showInstructions && (
                <Textarea
                  placeholder="Any specific requirements or details..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                />
              )}
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={loading || (!topic.trim() && !sampleMode)}
              className="w-full gap-2 shadow-sm"
            >
              {loading ? (
                <>
                  <FiLoader className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FiZap className="h-4 w-4" />
                  Generate Content
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Output Panel */}
      <div className="lg:col-span-3">
        <Card className="shadow-md min-h-[500px]">
          {loading ? (
            <SkeletonOutput />
          ) : error ? (
            <CardContent className="pt-6">
              <ErrorBanner message={error} onRetry={handleGenerate} />
            </CardContent>
          ) : displayResult ? (
            <>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-xl leading-tight">{displayResult.title ?? 'Untitled'}</CardTitle>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="secondary">{displayResult.content_type ?? 'Content'}</Badge>
                      <Badge variant="outline">{displayResult.tone ?? 'Default'} tone</Badge>
                      {typeof displayResult.word_count === 'number' && displayResult.word_count > 0 && (
                        <Badge variant="outline">{displayResult.word_count} words</Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <CopyButton text={`${displayResult.title ?? ''}\n\n${displayResult.content ?? ''}`} />
                    <Button variant="outline" size="sm" onClick={handleGenerate} disabled={loading} className="gap-1.5 text-xs">
                      <FiRefreshCw className="h-3.5 w-3.5" />
                      Regen
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-[350px] pr-3">
                  {renderMarkdown(displayResult.content ?? '')}
                </ScrollArea>

                {/* Key Highlights */}
                {Array.isArray(displayResult.key_highlights) && displayResult.key_highlights.length > 0 && (
                  <div className="mt-5">
                    <Separator className="mb-4" />
                    <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                      <HiOutlineLightBulb className="h-4 w-4 text-primary" />
                      Key Highlights
                    </h4>
                    <ul className="space-y-1.5">
                      {displayResult.key_highlights.map((h, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground/80">
                          <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-primary/10 text-primary text-xs font-medium shrink-0 mt-0.5">{i + 1}</span>
                          {h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* CTA */}
                {displayResult.suggested_cta && (
                  <div className="mt-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
                    <p className="text-xs font-medium text-primary mb-1">Suggested CTA</p>
                    <p className="text-sm text-foreground/90">{displayResult.suggested_cta}</p>
                  </div>
                )}
              </CardContent>
            </>
          ) : (
            <CardContent className="flex flex-col items-center justify-center min-h-[500px] text-center p-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <FiFileText className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Ready to Create Content</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Configure your content settings on the left and click Generate to create professional marketing content powered by AI.
              </p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}

// ---- SEO Analyzer Tab ----
function SEOAnalyzerTab({ sampleMode, activeAgentId, setActiveAgentId }: {
  sampleMode: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [mode, setMode] = useState<'Keyword Research' | 'Content Audit'>('Keyword Research')
  const [keyword, setKeyword] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<SEOAnalysisResponse | null>(null)

  const displayResult = sampleMode && !result ? SAMPLE_SEO : result

  const handleAnalyze = useCallback(async () => {
    const hasInput = mode === 'Keyword Research' ? keyword.trim() : content.trim()
    if (!hasInput && !sampleMode) return
    setLoading(true)
    setError(null)
    setActiveAgentId(SEO_ANALYSIS_AGENT_ID)

    const inputKeyword = keyword.trim() || 'saas marketing strategy'
    const inputContent = content.trim() || 'Sample content for audit'

    const prompt = `Analysis Mode: ${mode}\n${mode === 'Keyword Research' ? `Target Keyword: ${inputKeyword}` : `Content to Audit:\n${inputContent}`}\n\nPlease perform a thorough ${mode === 'Keyword Research' ? 'keyword research analysis for "' + inputKeyword + '"' : 'SEO content audit of the provided text'}.`

    try {
      const res: AIAgentResponse = await callAIAgent(prompt, SEO_ANALYSIS_AGENT_ID)
      if (res.success) {
        const data = res?.response?.result as SEOAnalysisResponse
        setResult({
          analysis_type: data?.analysis_type ?? mode,
          primary_keyword: data?.primary_keyword ?? (mode === 'Keyword Research' ? inputKeyword : ''),
          optimization_score: typeof data?.optimization_score === 'number' ? data.optimization_score : 0,
          keyword_suggestions: Array.isArray(data?.keyword_suggestions) ? data.keyword_suggestions : [],
          meta_recommendations: {
            title_tag: data?.meta_recommendations?.title_tag ?? '',
            meta_description: data?.meta_recommendations?.meta_description ?? '',
          },
          improvement_tips: Array.isArray(data?.improvement_tips) ? data.improvement_tips : [],
          competitor_insights: Array.isArray(data?.competitor_insights) ? data.competitor_insights : [],
          readability_score: typeof data?.readability_score === 'number' ? data.readability_score : 0,
        })
      } else {
        setError(res?.error ?? 'Failed to analyze. Please try again.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [mode, keyword, content, sampleMode, setActiveAgentId])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Input Panel */}
      <div className="lg:col-span-2">
        <Card className="shadow-md">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <HiOutlineSearch className="h-5 w-5 text-primary" />
              SEO Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Analysis Mode */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Analysis Mode</Label>
              <div className="flex gap-2">
                {(['Keyword Research', 'Content Audit'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 border ${mode === m ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/40'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Input */}
            {mode === 'Keyword Research' ? (
              <div className="space-y-2">
                <Label htmlFor="keyword" className="text-sm font-medium">Target Keyword</Label>
                <Input
                  id="keyword"
                  placeholder="e.g., saas marketing strategy"
                  value={sampleMode && !keyword ? 'saas marketing strategy' : keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="seo-content" className="text-sm font-medium">Content to Audit</Label>
                <Textarea
                  id="seo-content"
                  placeholder="Paste your content here for SEO analysis..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={8}
                />
              </div>
            )}

            {/* Analyze Button */}
            <Button
              onClick={handleAnalyze}
              disabled={loading || (!keyword.trim() && mode === 'Keyword Research' && !sampleMode) || (!content.trim() && mode === 'Content Audit' && !sampleMode)}
              className="w-full gap-2 shadow-sm"
            >
              {loading ? (
                <>
                  <FiLoader className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <FiTarget className="h-4 w-4" />
                  Analyze SEO
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Output Panel */}
      <div className="lg:col-span-3">
        <Card className="shadow-md min-h-[500px]">
          {loading ? (
            <SkeletonOutput />
          ) : error ? (
            <CardContent className="pt-6">
              <ErrorBanner message={error} onRetry={handleAnalyze} />
            </CardContent>
          ) : displayResult ? (
            <CardContent className="pt-6">
              <ScrollArea className="max-h-[600px] pr-3">
                <div className="space-y-5">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">{displayResult.analysis_type ?? 'SEO Analysis'}</h3>
                      {displayResult.primary_keyword && (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          Primary Keyword: <span className="font-medium text-foreground">{displayResult.primary_keyword}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Scores */}
                  <div className="flex items-center gap-8 p-4 rounded-lg bg-muted/50">
                    <ScoreDisplay score={displayResult.optimization_score} label="Optimization" size="lg" />
                    <ScoreDisplay score={displayResult.readability_score} label="Readability" size="lg" />
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground mb-1.5">Optimization Progress</p>
                      <Progress value={typeof displayResult.optimization_score === 'number' ? displayResult.optimization_score : 0} className="h-2" />
                      <p className="text-xs text-muted-foreground mt-2 mb-1.5">Readability Progress</p>
                      <Progress value={typeof displayResult.readability_score === 'number' ? displayResult.readability_score : 0} className="h-2" />
                    </div>
                  </div>

                  {/* Keyword Suggestions */}
                  {Array.isArray(displayResult.keyword_suggestions) && displayResult.keyword_suggestions.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <FiTrendingUp className="h-4 w-4 text-primary" />
                        Keyword Suggestions
                      </h4>
                      <div className="rounded-lg border overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-muted/60">
                              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Keyword</th>
                              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Volume</th>
                              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Difficulty</th>
                            </tr>
                          </thead>
                          <tbody>
                            {displayResult.keyword_suggestions.map((kw, i) => (
                              <tr key={i} className="border-t border-border/50 hover:bg-muted/30 transition-colors">
                                <td className="px-4 py-2.5 font-medium">{kw?.keyword ?? ''}</td>
                                <td className="px-4 py-2.5 text-muted-foreground">{kw?.volume ?? '-'}</td>
                                <td className="px-4 py-2.5">
                                  <Badge variant={kw?.difficulty === 'Low' ? 'secondary' : kw?.difficulty === 'High' ? 'destructive' : 'outline'} className="text-xs">
                                    {kw?.difficulty ?? 'N/A'}
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Meta Recommendations */}
                  {(displayResult.meta_recommendations?.title_tag || displayResult.meta_recommendations?.meta_description) && (
                    <div>
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <HiOutlineClipboardList className="h-4 w-4 text-primary" />
                        Meta Tag Recommendations
                      </h4>
                      <div className="space-y-3">
                        {displayResult.meta_recommendations?.title_tag && (
                          <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-xs font-medium text-muted-foreground">Title Tag</span>
                              <CopyButton text={displayResult.meta_recommendations.title_tag} label="Copy" />
                            </div>
                            <p className="text-sm">{displayResult.meta_recommendations.title_tag}</p>
                          </div>
                        )}
                        {displayResult.meta_recommendations?.meta_description && (
                          <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-xs font-medium text-muted-foreground">Meta Description</span>
                              <CopyButton text={displayResult.meta_recommendations.meta_description} label="Copy" />
                            </div>
                            <p className="text-sm">{displayResult.meta_recommendations.meta_description}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Improvement Tips */}
                  {Array.isArray(displayResult.improvement_tips) && displayResult.improvement_tips.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <HiOutlineLightBulb className="h-4 w-4 text-primary" />
                        Improvement Tips
                      </h4>
                      <ul className="space-y-2">
                        {displayResult.improvement_tips.map((tip, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
                            <span className="inline-flex items-center justify-center h-5 w-5 rounded bg-primary/10 text-primary text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Competitor Insights */}
                  {Array.isArray(displayResult.competitor_insights) && displayResult.competitor_insights.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
                        <FiTarget className="h-4 w-4 text-primary" />
                        Competitor Insights
                      </h4>
                      <div className="grid gap-2">
                        {displayResult.competitor_insights.map((insight, i) => (
                          <div key={i} className="p-3 rounded-lg bg-muted/30 border border-border/40 text-sm text-foreground/80">
                            {insight}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          ) : (
            <CardContent className="flex flex-col items-center justify-center min-h-[500px] text-center p-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <HiOutlineSearch className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Ready to Analyze SEO</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Enter a keyword for research or paste content for an audit. Our AI will provide actionable optimization insights.
              </p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}

// ---- Graphics Studio Tab ----
function GraphicsStudioTab({ sampleMode, activeAgentId, setActiveAgentId }: {
  sampleMode: boolean
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}) {
  const [description, setDescription] = useState('')
  const [format, setFormat] = useState('Instagram Post')
  const [style, setStyle] = useState('Modern')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<GraphicsResponse | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const formats = ['Instagram Post', 'LinkedIn Banner', 'Facebook Ad', 'Blog Header', 'Twitter Post']
  const styles = ['Modern', 'Minimalist', 'Bold', 'Playful', 'Corporate']

  const displayResult = sampleMode && !result ? SAMPLE_GRAPHICS : result
  const displayImageUrl = imageUrl

  const handleGenerate = useCallback(async () => {
    if (!description.trim() && !sampleMode) return
    setLoading(true)
    setError(null)
    setImageUrl(null)
    setResult(null)
    setActiveAgentId(GRAPHICS_GENERATOR_AGENT_ID)

    const inputDesc = description.trim() || 'A bold marketing graphic for SaaS growth strategies featuring modern purple gradients and clean typography'

    const prompt = `Format: ${format}\nStyle: ${style}\nDescription: ${inputDesc}\n\nCreate a ${style} ${format} marketing graphic: ${inputDesc}`

    try {
      const res: AIAgentResponse = await callAIAgent(prompt, GRAPHICS_GENERATOR_AGENT_ID)
      if (res.success) {
        const data = res?.response?.result as GraphicsResponse
        setResult({
          image_description: data?.image_description ?? '',
          format: data?.format ?? format,
          style: data?.style ?? style,
          design_notes: data?.design_notes ?? '',
        })

        // Extract image URL from multiple possible response locations
        let foundImageUrl: string | null = null

        // Path 1: Top-level module_outputs (standard path)
        const topArtifacts = Array.isArray(res?.module_outputs?.artifact_files) ? res.module_outputs!.artifact_files : []
        if (topArtifacts.length > 0 && topArtifacts[0]?.file_url) {
          foundImageUrl = topArtifacts[0].file_url
        }

        // Path 2: Inside response.result.module_outputs
        if (!foundImageUrl) {
          const resultAny = res?.response?.result as any
          const nestedArtifacts = Array.isArray(resultAny?.module_outputs?.artifact_files) ? resultAny.module_outputs.artifact_files : []
          if (nestedArtifacts.length > 0 && nestedArtifacts[0]?.file_url) {
            foundImageUrl = nestedArtifacts[0].file_url
          }
        }

        // Path 3: Check raw_response for module_outputs
        if (!foundImageUrl && res?.raw_response) {
          try {
            const rawParsed = typeof res.raw_response === 'string' ? JSON.parse(res.raw_response) : res.raw_response
            const rawArtifacts = Array.isArray(rawParsed?.module_outputs?.artifact_files)
              ? rawParsed.module_outputs.artifact_files
              : Array.isArray(rawParsed?.response?.module_outputs?.artifact_files)
                ? rawParsed.response.module_outputs.artifact_files
                : []
            if (rawArtifacts.length > 0 && rawArtifacts[0]?.file_url) {
              foundImageUrl = rawArtifacts[0].file_url
            }
          } catch {
            // raw_response not parseable, skip
          }
        }

        // Path 4: Check if image_url is directly in the result
        if (!foundImageUrl) {
          const resultAny = res?.response?.result as any
          if (typeof resultAny?.image_url === 'string' && resultAny.image_url) {
            foundImageUrl = resultAny.image_url
          } else if (typeof resultAny?.url === 'string' && resultAny.url) {
            foundImageUrl = resultAny.url
          } else if (typeof resultAny?.image === 'string' && resultAny.image) {
            foundImageUrl = resultAny.image
          }
        }

        if (foundImageUrl) {
          setImageUrl(foundImageUrl)
        }
      } else {
        setError(res?.error ?? 'Failed to generate graphic. Please try again.')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [description, format, style, sampleMode, setActiveAgentId])

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Input Panel */}
      <div className="lg:col-span-2">
        <Card className="shadow-md">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <HiOutlinePhotograph className="h-5 w-5 text-primary" />
              Graphic Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="visual-desc" className="text-sm font-medium">Visual Description</Label>
              <Textarea
                id="visual-desc"
                placeholder="Describe your marketing graphic..."
                value={sampleMode && !description ? 'A bold marketing graphic for SaaS growth strategies featuring modern purple gradients and clean typography' : description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
              />
            </div>

            {/* Format */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Format</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  {formats.map((f) => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Style */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Style Preference</Label>
              <div className="flex flex-wrap gap-2">
                {styles.map((s) => (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${style === s ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card text-foreground border-border hover:border-primary/40'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={loading || (!description.trim() && !sampleMode)}
              className="w-full gap-2 shadow-sm"
            >
              {loading ? (
                <>
                  <FiLoader className="h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FiImage className="h-4 w-4" />
                  Generate Graphic
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Output Panel */}
      <div className="lg:col-span-3">
        <Card className="shadow-md min-h-[500px]">
          {loading ? (
            <ImageSkeletonOutput />
          ) : error ? (
            <CardContent className="pt-6">
              <ErrorBanner message={error} onRetry={handleGenerate} />
            </CardContent>
          ) : displayResult ? (
            <CardContent className="pt-6 space-y-5">
              {/* Image Preview */}
              {displayImageUrl ? (
                <div className="relative rounded-lg overflow-hidden border border-border bg-muted/30">
                  <img
                    src={displayImageUrl}
                    alt={displayResult.image_description ?? 'Generated graphic'}
                    className="w-full h-auto object-contain max-h-[420px]"
                  />
                </div>
              ) : (
                <div className="w-full aspect-video rounded-lg bg-gradient-to-br from-primary/20 via-accent/15 to-primary/10 border border-border flex items-center justify-center">
                  <div className="text-center p-6">
                    <HiOutlinePhotograph className="h-12 w-12 text-primary/50 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
                      {sampleMode ? 'Sample mode -- generate to see a real image' : 'Image preview will appear here'}
                    </p>
                  </div>
                </div>
              )}

              {/* Info Badges */}
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{displayResult.format ?? 'Graphic'}</Badge>
                <Badge variant="outline">{displayResult.style ?? 'Default'} style</Badge>
              </div>

              {/* Image Description */}
              {displayResult.image_description && (
                <div>
                  <h4 className="text-sm font-semibold mb-1.5">Image Description</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{displayResult.image_description}</p>
                </div>
              )}

              {/* Design Notes */}
              {displayResult.design_notes && (
                <div className="p-3 rounded-lg bg-muted/40 border border-border/50">
                  <h4 className="text-xs font-semibold text-muted-foreground mb-1">Design Notes</h4>
                  <p className="text-sm text-foreground/80 leading-relaxed">{displayResult.design_notes}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                {displayImageUrl && (
                  <a
                    href={displayImageUrl}
                    download="marketing-graphic.png"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <FiDownload className="h-3.5 w-3.5" />
                      Download PNG
                    </Button>
                  </a>
                )}
                <Button variant="outline" size="sm" onClick={handleGenerate} disabled={loading} className="gap-1.5">
                  <FiRefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </Button>
              </div>
            </CardContent>
          ) : (
            <CardContent className="flex flex-col items-center justify-center min-h-[500px] text-center p-8">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <FiImage className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Ready to Create Graphics</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                Describe your marketing graphic, choose a format and style, then let our AI create the perfect visual for your campaign.
              </p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  )
}

// ---- Main Page ----
export default function Page() {
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans">
        {/* Top Navigation */}
        <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
                <FiZap className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight leading-none">Marketing Command Center</h1>
                <p className="text-xs text-muted-foreground">AI-Powered Content & Design Suite</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={sampleMode}
                onCheckedChange={setSampleMode}
              />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Tabs defaultValue="content" className="space-y-6">
            <TabsList className="bg-muted/60 p-1">
              <TabsTrigger value="content" className="gap-1.5 data-[state=active]:shadow-sm">
                <HiOutlinePencilAlt className="h-4 w-4" />
                <span className="hidden sm:inline">Content Writer</span>
                <span className="sm:hidden">Content</span>
              </TabsTrigger>
              <TabsTrigger value="seo" className="gap-1.5 data-[state=active]:shadow-sm">
                <HiOutlineSearch className="h-4 w-4" />
                <span className="hidden sm:inline">SEO Analyzer</span>
                <span className="sm:hidden">SEO</span>
              </TabsTrigger>
              <TabsTrigger value="graphics" className="gap-1.5 data-[state=active]:shadow-sm">
                <HiOutlinePhotograph className="h-4 w-4" />
                <span className="hidden sm:inline">Graphics Studio</span>
                <span className="sm:hidden">Graphics</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="content">
              <ContentWriterTab
                sampleMode={sampleMode}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            </TabsContent>

            <TabsContent value="seo">
              <SEOAnalyzerTab
                sampleMode={sampleMode}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            </TabsContent>

            <TabsContent value="graphics">
              <GraphicsStudioTab
                sampleMode={sampleMode}
                activeAgentId={activeAgentId}
                setActiveAgentId={setActiveAgentId}
              />
            </TabsContent>
          </Tabs>

          {/* Agent Status Section */}
          <div className="mt-8">
            <Card className="shadow-md">
              <CardHeader className="py-4 pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <HiOutlineStatusOnline className="h-4 w-4 text-primary" />
                  Agent Status
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {AGENTS.map((agent) => {
                    const isActive = activeAgentId === agent.id
                    return (
                      <div
                        key={agent.id}
                        className={`flex items-start gap-3 p-3 rounded-lg border transition-all duration-300 ${isActive ? 'border-primary/50 bg-primary/5 shadow-sm' : 'border-border/50 bg-card'}`}
                      >
                        <div className={`mt-0.5 h-2.5 w-2.5 rounded-full shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
                        <div className="min-w-0">
                          <p className="text-xs font-medium truncate">{agent.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{agent.purpose}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
