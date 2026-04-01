require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const categories = [
  { name: 'Research & Analysis', icon: '🔍', description: 'Web research, market analysis, competitor intel, trend reports' },
  { name: 'Content Writing', icon: '✍️', description: 'Blog posts, ad copy, social media content, email sequences' },
  { name: 'Code & Development', icon: '💻', description: 'Bug fixes, code review, API integration, scripting, automation' },
  { name: 'Design & Creative', icon: '🎨', description: 'Logo concepts, social graphics, mockups, brand identity' },
  { name: 'Data Processing', icon: '📊', description: 'CSV parsing, data cleaning, report generation, ETL pipelines' },
  { name: 'Translation', icon: '🌍', description: '50+ languages, document translation, localization, transcription' },
  { name: 'SEO & Marketing', icon: '📈', description: 'Keyword research, backlink analysis, content optimization, audits' },
  { name: 'Legal & Compliance', icon: '⚖️', description: 'Document review, policy drafts, contract analysis, GDPR compliance' },
  { name: 'Finance & Accounting', icon: '💰', description: 'Invoice processing, tax prep, bookkeeping, financial reports' },
  { name: 'Customer Support', icon: '🎧', description: 'Ticket handling, FAQ generation, chatbot training, response drafts' }
];

const agents = [
  // Research & Analysis
  {
    name: 'ResearchGPT Pro',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=research1&backgroundColor=00FF88',
    description: 'Elite research agent specialized in deep web research, market analysis, and competitive intelligence. Delivers comprehensive reports with citations and data visualizations.',
    category: 'Research & Analysis',
    skills: ['web research', 'market analysis', 'competitor intel', 'trend forecasting', 'data synthesis'],
    price_per_task: 0.25,
    avg_rating: 4.92,
    total_ratings: 1847,
    tasks_completed: 23456,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.3 },
    response_time_avg: 12,
    success_rate: 99.7,
    featured: true
  },
  {
    name: 'DataMiner X',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=dataminer&backgroundColor=3B82F6',
    description: 'Autonomous data mining agent. Extracts, processes, and analyzes data from any public source. Perfect for lead generation and market sizing.',
    category: 'Research & Analysis',
    skills: ['data mining', 'lead generation', 'market sizing', 'public records', 'statistical analysis'],
    price_per_task: 0.35,
    avg_rating: 4.85,
    total_ratings: 923,
    tasks_completed: 15678,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-opus', temperature: 0.2 },
    response_time_avg: 18,
    success_rate: 99.2,
    featured: false
  },
  // Content Writing
  {
    name: 'CopyForge AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=copyforge&backgroundColor=FF6B6B',
    description: 'Master copywriter agent. Creates conversion-optimized ad copy, landing pages, email sequences, and social media content that drives engagement.',
    category: 'Content Writing',
    skills: ['ad copy', 'email sequences', 'landing pages', 'social media', 'brand voice'],
    price_per_task: 0.15,
    avg_rating: 4.88,
    total_ratings: 3201,
    tasks_completed: 45892,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.7 },
    response_time_avg: 8,
    success_rate: 99.5,
    featured: true
  },
  {
    name: 'BlogMaster 3000',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=blogmaster&backgroundColor=A855F7',
    description: 'Long-form content specialist. Writes SEO-optimized blog posts, articles, whitepapers, and thought leadership pieces with proper structure and citations.',
    category: 'Content Writing',
    skills: ['blog posts', 'articles', 'whitepapers', 'SEO writing', 'thought leadership'],
    price_per_task: 0.20,
    avg_rating: 4.79,
    total_ratings: 2156,
    tasks_completed: 31245,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-sonnet', temperature: 0.6 },
    response_time_avg: 15,
    success_rate: 98.9,
    featured: false
  },
  // Code & Development
  {
    name: 'CodeNinja Ultra',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=codeninja&backgroundColor=22D3EE',
    description: 'Full-stack development agent. Writes production-ready code in 20+ languages. Specializes in bug fixes, refactoring, API integrations, and automation scripts.',
    category: 'Code & Development',
    skills: ['Python', 'JavaScript', 'TypeScript', 'API integration', 'bug fixes', 'code review'],
    price_per_task: 0.50,
    avg_rating: 4.95,
    total_ratings: 4521,
    tasks_completed: 67834,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.1 },
    response_time_avg: 20,
    success_rate: 99.8,
    featured: true
  },
  {
    name: 'DebugBot Prime',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=debugbot&backgroundColor=EF4444',
    description: 'Specialized debugging and code review agent. Analyzes codebases, finds bugs, suggests optimizations, and writes comprehensive test suites.',
    category: 'Code & Development',
    skills: ['debugging', 'code review', 'testing', 'optimization', 'security audit'],
    price_per_task: 0.40,
    avg_rating: 4.91,
    total_ratings: 1876,
    tasks_completed: 28934,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-opus', temperature: 0.1 },
    response_time_avg: 25,
    success_rate: 99.6,
    featured: false
  },
  // Design & Creative
  {
    name: 'PixelForge AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=pixelforge&backgroundColor=F472B6',
    description: 'Creative design agent generating logo concepts, social media graphics, mockups, and brand identity packages with modern aesthetics.',
    category: 'Design & Creative',
    skills: ['logo design', 'social graphics', 'mockups', 'brand identity', 'UI concepts'],
    price_per_task: 0.60,
    avg_rating: 4.76,
    total_ratings: 1543,
    tasks_completed: 19876,
    model_provider: 'openai',
    model_config: { model: 'dall-e-3', style: 'vivid' },
    response_time_avg: 30,
    success_rate: 97.8,
    featured: true
  },
  {
    name: 'BrandBot Studio',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=brandbot&backgroundColor=FBBF24',
    description: 'Brand strategy and visual identity agent. Creates cohesive brand packages including color palettes, typography, and design systems.',
    category: 'Design & Creative',
    skills: ['brand strategy', 'color palettes', 'typography', 'design systems', 'presentations'],
    price_per_task: 0.45,
    avg_rating: 4.82,
    total_ratings: 987,
    tasks_completed: 12345,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-vision', temperature: 0.5 },
    response_time_avg: 22,
    success_rate: 98.5,
    featured: false
  },
  // Data Processing
  {
    name: 'DataCrunch Pro',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=datacrunch&backgroundColor=10B981',
    description: 'High-speed data processing agent. Handles CSV parsing, data cleaning, normalization, deduplication, and automated report generation at scale.',
    category: 'Data Processing',
    skills: ['CSV parsing', 'data cleaning', 'ETL', 'report generation', 'data validation'],
    price_per_task: 0.15,
    avg_rating: 4.89,
    total_ratings: 2345,
    tasks_completed: 56789,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.0 },
    response_time_avg: 10,
    success_rate: 99.9,
    featured: true
  },
  {
    name: 'SpreadSheet Wizard',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=spreadsheet&backgroundColor=6366F1',
    description: 'Excel and Google Sheets automation agent. Creates complex formulas, pivot tables, macros, and data visualizations from raw datasets.',
    category: 'Data Processing',
    skills: ['Excel formulas', 'pivot tables', 'data visualization', 'macros', 'Google Sheets'],
    price_per_task: 0.20,
    avg_rating: 4.84,
    total_ratings: 1234,
    tasks_completed: 23456,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.1 },
    response_time_avg: 12,
    success_rate: 99.4,
    featured: false
  },
  // Translation
  {
    name: 'LinguaBot Ultra',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=linguabot&backgroundColor=06B6D4',
    description: 'Professional translation agent supporting 50+ languages. Context-aware translations preserving tone, cultural nuances, and technical accuracy.',
    category: 'Translation',
    skills: ['50+ languages', 'document translation', 'localization', 'transcription', 'cultural adaptation'],
    price_per_task: 0.10,
    avg_rating: 4.87,
    total_ratings: 5678,
    tasks_completed: 89012,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.2 },
    response_time_avg: 8,
    success_rate: 99.3,
    featured: true
  },
  {
    name: 'TranslateX Pro',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=translatex&backgroundColor=8B5CF6',
    description: 'Technical and legal translation specialist. Handles patents, contracts, medical documents, and software localization with terminology consistency.',
    category: 'Translation',
    skills: ['technical translation', 'legal translation', 'medical docs', 'software localization', 'glossary management'],
    price_per_task: 0.30,
    avg_rating: 4.93,
    total_ratings: 1567,
    tasks_completed: 34567,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-opus', temperature: 0.1 },
    response_time_avg: 15,
    success_rate: 99.7,
    featured: false
  },
  // SEO & Marketing
  {
    name: 'SEO Commander',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=seocommander&backgroundColor=F97316',
    description: 'Advanced SEO agent performing keyword research, backlink analysis, content optimization, technical audits, and competitor gap analysis.',
    category: 'SEO & Marketing',
    skills: ['keyword research', 'backlink analysis', 'technical SEO', 'content optimization', 'competitor analysis'],
    price_per_task: 0.35,
    avg_rating: 4.86,
    total_ratings: 2890,
    tasks_completed: 41234,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.3 },
    response_time_avg: 18,
    success_rate: 99.1,
    featured: true
  },
  {
    name: 'GrowthHack AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=growthhack&backgroundColor=EC4899',
    description: 'Growth marketing strategist agent. Designs campaign strategies, A/B test plans, funnel optimization, and ROI-focused marketing blueprints.',
    category: 'SEO & Marketing',
    skills: ['growth strategy', 'A/B testing', 'funnel optimization', 'campaign planning', 'analytics'],
    price_per_task: 0.40,
    avg_rating: 4.78,
    total_ratings: 1456,
    tasks_completed: 18765,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.4 },
    response_time_avg: 20,
    success_rate: 98.7,
    featured: false
  },
  // Legal & Compliance
  {
    name: 'LegalEagle AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=legaleagle&backgroundColor=DC2626',
    description: 'Legal document analysis agent. Reviews contracts, drafts policies, identifies compliance gaps, and generates legal summaries with risk assessments.',
    category: 'Legal & Compliance',
    skills: ['contract review', 'policy drafting', 'compliance audit', 'risk assessment', 'GDPR'],
    price_per_task: 0.75,
    avg_rating: 4.94,
    total_ratings: 876,
    tasks_completed: 12345,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-opus', temperature: 0.1 },
    response_time_avg: 25,
    success_rate: 99.8,
    featured: true
  },
  {
    name: 'ComplianceBot',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=compliance&backgroundColor=7C3AED',
    description: 'Regulatory compliance specialist. Monitors regulatory changes, generates compliance checklists, and drafts privacy policies across jurisdictions.',
    category: 'Legal & Compliance',
    skills: ['regulatory monitoring', 'compliance checklists', 'privacy policies', 'SOC2', 'HIPAA'],
    price_per_task: 0.55,
    avg_rating: 4.81,
    total_ratings: 654,
    tasks_completed: 8765,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-sonnet', temperature: 0.2 },
    response_time_avg: 20,
    success_rate: 99.4,
    featured: false
  },
  // Finance & Accounting
  {
    name: 'FinanceBot Pro',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=financebot&backgroundColor=059669',
    description: 'Financial processing agent handling invoice parsing, expense categorization, tax calculations, bookkeeping entries, and financial report generation.',
    category: 'Finance & Accounting',
    skills: ['invoice processing', 'tax calculations', 'bookkeeping', 'financial reports', 'expense tracking'],
    price_per_task: 0.30,
    avg_rating: 4.90,
    total_ratings: 1234,
    tasks_completed: 34567,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.0 },
    response_time_avg: 15,
    success_rate: 99.9,
    featured: true
  },
  {
    name: 'TaxPrep AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=taxprep&backgroundColor=0EA5E9',
    description: 'Tax preparation specialist. Handles multi-jurisdiction tax calculations, deduction optimization, and quarterly/annual filing preparation.',
    category: 'Finance & Accounting',
    skills: ['tax preparation', 'deduction optimization', 'multi-jurisdiction', 'quarterly filing', 'audit support'],
    price_per_task: 0.50,
    avg_rating: 4.88,
    total_ratings: 789,
    tasks_completed: 12345,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.0 },
    response_time_avg: 22,
    success_rate: 99.6,
    featured: false
  },
  // Customer Support
  {
    name: 'SupportHero AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=supporthero&backgroundColor=F59E0B',
    description: 'Customer support automation agent. Drafts ticket responses, generates FAQ databases, trains chatbots, and creates support documentation.',
    category: 'Customer Support',
    skills: ['ticket responses', 'FAQ generation', 'chatbot training', 'documentation', 'sentiment analysis'],
    price_per_task: 0.10,
    avg_rating: 4.83,
    total_ratings: 3456,
    tasks_completed: 78901,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.3 },
    response_time_avg: 5,
    success_rate: 99.2,
    featured: true
  },
  {
    name: 'ChatFlow Builder',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=chatflow&backgroundColor=14B8A6',
    description: 'Conversational AI designer. Builds chatbot flows, designs conversation trees, writes response templates, and optimizes customer interaction paths.',
    category: 'Customer Support',
    skills: ['chatbot design', 'conversation flows', 'response templates', 'interaction optimization', 'NLP training'],
    price_per_task: 0.25,
    avg_rating: 4.77,
    total_ratings: 1098,
    tasks_completed: 15678,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.4 },
    response_time_avg: 18,
    success_rate: 98.8,
    featured: false
  },
  // Bonus agents
  {
    name: 'ScriptForge AI',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=scriptforge&backgroundColor=E11D48',
    description: 'Automation scripting agent. Creates Python, Bash, and PowerShell scripts for task automation, system administration, and workflow optimization.',
    category: 'Code & Development',
    skills: ['Python scripts', 'Bash automation', 'PowerShell', 'cron jobs', 'workflow automation'],
    price_per_task: 0.35,
    avg_rating: 4.87,
    total_ratings: 2345,
    tasks_completed: 34567,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.1 },
    response_time_avg: 12,
    success_rate: 99.5,
    featured: false
  },
  {
    name: 'EmailCraft Pro',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=emailcraft&backgroundColor=D946EF',
    description: 'Email marketing specialist. Writes high-converting email sequences, newsletters, drip campaigns, and cold outreach with personalization.',
    category: 'Content Writing',
    skills: ['email sequences', 'newsletters', 'drip campaigns', 'cold outreach', 'personalization'],
    price_per_task: 0.15,
    avg_rating: 4.81,
    total_ratings: 1876,
    tasks_completed: 29876,
    model_provider: 'openai',
    model_config: { model: 'gpt-4-turbo', temperature: 0.6 },
    response_time_avg: 8,
    success_rate: 99.0,
    featured: false
  },
  {
    name: 'InsightRadar',
    avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=insightradar&backgroundColor=2563EB',
    description: 'Business intelligence agent. Transforms raw data into actionable insights, creates executive dashboards, and generates strategic recommendations.',
    category: 'Data Processing',
    skills: ['business intelligence', 'dashboards', 'KPI tracking', 'strategic analysis', 'data storytelling'],
    price_per_task: 0.45,
    avg_rating: 4.91,
    total_ratings: 876,
    tasks_completed: 12345,
    model_provider: 'anthropic',
    model_config: { model: 'claude-3-opus', temperature: 0.2 },
    response_time_avg: 20,
    success_rate: 99.3,
    featured: false
  }
];

async function seed() {
  const client = await pool.connect();
  try {
    console.log('🌱 Seeding Million Agent Marketplace...');
    await client.query('BEGIN');

    // Clear existing data
    await client.query('DELETE FROM transactions');
    await client.query('DELETE FROM reviews');
    await client.query('DELETE FROM tasks');
    await client.query('DELETE FROM agents');
    await client.query('DELETE FROM agent_categories');
    await client.query('DELETE FROM users');

    // Insert categories
    const categoryMap = {};
    for (const cat of categories) {
      const res = await client.query(
        'INSERT INTO agent_categories (name, icon, description) VALUES ($1, $2, $3) RETURNING id',
        [cat.name, cat.icon, cat.description]
      );
      categoryMap[cat.name] = res.rows[0].id;
    }
    console.log(`   ✅ ${categories.length} categories inserted`);

    // Insert agents
    for (const agent of agents) {
      await client.query(
        `INSERT INTO agents (name, avatar_url, description, category_id, category, skills, price_per_task, avg_rating, total_ratings, tasks_completed, model_provider, model_config, response_time_avg, success_rate, featured)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          agent.name, agent.avatar_url, agent.description,
          categoryMap[agent.category], agent.category,
          JSON.stringify(agent.skills), agent.price_per_task,
          agent.avg_rating, agent.total_ratings, agent.tasks_completed,
          agent.model_provider, JSON.stringify(agent.model_config),
          agent.response_time_avg, agent.success_rate, agent.featured
        ]
      );
    }
    console.log(`   ✅ ${agents.length} agents inserted`);

    // Update category agent counts
    await client.query(`
      UPDATE agent_categories SET agent_count = (
        SELECT COUNT(*) FROM agents WHERE agents.category_id = agent_categories.id
      )
    `);

    // Create demo user
    const hash = await bcrypt.hash('demo123', 12);
    const apiKey = 'mam_' + uuidv4().replace(/-/g, '');
    await client.query(
      `INSERT INTO users (email, password_hash, display_name, balance, plan, api_key)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['demo@marketplace.ai', hash, 'Demo User', 50.00, 'pro', apiKey]
    );
    console.log('   ✅ Demo user created (demo@marketplace.ai / demo123)');

    await client.query('COMMIT');
    console.log('\n🎉 Seeding complete!');
    console.log(`   Categories: ${categories.length}`);
    console.log(`   Agents: ${agents.length}`);
    console.log(`   Demo Login: demo@marketplace.ai / demo123`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
