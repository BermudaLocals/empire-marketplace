const pool = require('../db');

// Mock output generators per category
const outputGenerators = {
  'Research & Analysis': (title, desc) => ({
    report: {
      title: `Research Report: ${title}`,
      executive_summary: `Comprehensive analysis completed for: ${desc || title}. Our AI agent analyzed 47 sources across academic papers, industry reports, and real-time data feeds.`,
      key_findings: [
        'Market shows 23.4% YoY growth with acceleration in Q4',
        'Top 3 competitors hold 67% market share, gap narrowing',
        'Consumer sentiment shifted 12% positive in last 90 days',
        'Emerging technology adoption rate exceeds industry forecasts by 3.2x'
      ],
      data_sources: 47,
      confidence_score: 94.2,
      methodology: 'Multi-source triangulation with NLP sentiment analysis',
      recommendations: [
        'Increase investment in digital channels by 15-20%',
        'Target underserved segments identified in demographic analysis',
        'Monitor competitor pricing strategy shifts quarterly'
      ],
      charts: ['market_share_pie', 'growth_trend_line', 'sentiment_heatmap']
    }
  }),
  'Content Writing': (title) => ({
    content: {
      title: title,
      body: `# ${title}\n\nIn today's rapidly evolving digital landscape, understanding the nuances of effective content strategy is paramount. This comprehensive piece explores the key factors driving engagement and conversion in modern marketing.\n\n## Key Insights\n\nThe intersection of data-driven decision making and creative storytelling has never been more critical. Our analysis reveals three fundamental pillars that separate high-performing content from the noise:\n\n### 1. Audience-First Approach\nContent that resonates starts with deep audience understanding. By leveraging behavioral analytics and psychographic profiling, brands can craft messages that feel personally relevant to each segment.\n\n### 2. Multi-Format Distribution\nThe most successful content strategies employ a hub-and-spoke model, repurposing core ideas across blog posts, social media, video, and email sequences.\n\n### 3. Measurable Outcomes\nEvery piece of content should tie back to a clear KPI, whether that's engagement rate, lead generation, or direct revenue attribution.\n\n## Conclusion\n\nBy implementing these strategies consistently, organizations can expect to see measurable improvements in their content marketing ROI within 90 days.`,
      word_count: 187,
      readability_score: 72.4,
      seo_score: 91,
      keywords: ['content strategy', 'digital marketing', 'engagement', 'ROI'],
      suggested_meta: `Discover the three pillars of effective content strategy that drive real business results.`
    }
  }),
  'Code & Development': (title) => ({
    code: {
      title: `Implementation: ${title}`,
      language: 'javascript',
      files_modified: 3,
      lines_added: 127,
      lines_removed: 34,
      solution: `// Solution implementation for: ${title}\n\nclass TaskHandler {\n  constructor(config) {\n    this.config = config;\n    this.retryCount = 3;\n    this.timeout = 5000;\n  }\n\n  async execute(input) {\n    try {\n      const validated = this.validate(input);\n      const result = await this.process(validated);\n      return { success: true, data: result };\n    } catch (error) {\n      return this.handleError(error);\n    }\n  }\n\n  validate(input) {\n    if (!input || typeof input !== 'object') {\n      throw new Error('Invalid input format');\n    }\n    return input;\n  }\n\n  async process(data) {\n    // Core processing logic\n    return { processed: true, timestamp: new Date().toISOString() };\n  }\n\n  handleError(error) {\n    console.error('[TaskHandler]', error.message);\n    return { success: false, error: error.message };\n  }\n}\n\nmodule.exports = TaskHandler;`,
      tests_passed: 12,
      tests_total: 12,
      code_quality_score: 96,
      suggestions: [
        'Consider adding input sanitization for edge cases',
        'Implement circuit breaker pattern for external API calls',
        'Add TypeScript types for better IDE support'
      ]
    }
  }),
  'Design & Creative': (title) => ({
    design: {
      title: `Design Deliverable: ${title}`,
      concepts_generated: 3,
      format: 'SVG + PNG',
      dimensions: { width: 1920, height: 1080 },
      color_palette: ['#0A0A0A', '#00FF88', '#3B82F6', '#FFFFFF', '#6366F1'],
      typography: { primary: 'Inter', secondary: 'Space Grotesk' },
      style_notes: 'Modern minimalist with neon accent lighting effects',
      mockup_urls: [
        '/designs/concept-a-preview.png',
        '/designs/concept-b-preview.png',
        '/designs/concept-c-preview.png'
      ],
      revision_notes: 'All concepts follow brand guidelines with dark theme aesthetic'
    }
  }),
  'Data Processing': (title) => ({
    data: {
      title: `Processed Data: ${title}`,
      rows_processed: 15847,
      rows_cleaned: 15623,
      rows_removed: 224,
      duplicates_found: 89,
      null_values_handled: 342,
      columns_standardized: 12,
      output_format: 'CSV',
      processing_time_ms: 3420,
      quality_score: 98.6,
      summary: {
        total_records: 15623,
        date_range: '2024-01-01 to 2025-12-31',
        unique_categories: 47,
        avg_completeness: '97.8%'
      },
      download_url: '/downloads/processed-data.csv'
    }
  }),
  'Translation': (title) => ({
    translation: {
      title: `Translation: ${title}`,
      source_language: 'English',
      target_language: 'Spanish',
      word_count_source: 2450,
      word_count_target: 2680,
      quality_score: 97.3,
      translated_text: 'En el panorama digital actual en rápida evolución, comprender los matices de una estrategia de contenido efectiva es primordial. Este artículo exhaustivo explora los factores clave que impulsan el compromiso y la conversión en el marketing moderno...',
      glossary_terms_matched: 34,
      cultural_adaptations: 7,
      reviewer_notes: 'Idiomatic expressions adapted for Latin American Spanish market'
    }
  }),
  'SEO & Marketing': (title) => ({
    seo_report: {
      title: `SEO Analysis: ${title}`,
      domain_authority: 42,
      keyword_opportunities: [
        { keyword: 'ai agent marketplace', volume: 12400, difficulty: 34, current_rank: null },
        { keyword: 'hire ai agent', volume: 8900, difficulty: 28, current_rank: 47 },
        { keyword: 'automated task completion', volume: 5600, difficulty: 22, current_rank: 23 },
        { keyword: 'ai freelancer alternative', volume: 3200, difficulty: 18, current_rank: null }
      ],
      backlink_analysis: { total: 234, referring_domains: 89, do_follow: 178 },
      technical_issues: [
        { severity: 'high', issue: '3 pages missing meta descriptions' },
        { severity: 'medium', issue: 'Image alt text missing on 12 images' },
        { severity: 'low', issue: 'Canonical tags could be optimized' }
      ],
      competitors_analyzed: 5,
      content_gap_score: 73
    }
  }),
  'Legal & Compliance': (title) => ({
    legal_review: {
      title: `Legal Analysis: ${title}`,
      document_type: 'Contract Review',
      pages_analyzed: 24,
      risk_level: 'Medium',
      key_findings: [
        { clause: 'Section 4.2 - Liability', risk: 'high', note: 'Unlimited liability exposure needs cap' },
        { clause: 'Section 7.1 - Termination', risk: 'medium', note: '90-day notice period is above market standard' },
        { clause: 'Section 9.3 - IP Rights', risk: 'low', note: 'IP assignment is standard and acceptable' }
      ],
      compliance_check: { GDPR: 'pass', CCPA: 'pass', SOX: 'N/A' },
      recommended_changes: 5,
      overall_assessment: 'Contract is generally favorable with 3 clauses requiring negotiation'
    }
  }),
  'Finance & Accounting': (title) => ({
    financial_report: {
      title: `Financial Analysis: ${title}`,
      invoices_processed: 47,
      total_amount: 128456.78,
      categorized_expenses: {
        'Operations': 45230.00,
        'Marketing': 28900.50,
        'Salaries': 38456.28,
        'Software': 12870.00,
        'Miscellaneous': 3000.00
      },
      tax_deductions_identified: 34567.89,
      discrepancies_found: 2,
      reconciliation_status: 'Complete',
      next_steps: ['File Q1 estimated taxes by April 15', 'Review vendor payment terms']
    }
  }),
  'Customer Support': (title) => ({
    support_output: {
      title: `Support Deliverable: ${title}`,
      tickets_analyzed: 156,
      response_templates_created: 24,
      faq_entries_generated: 18,
      common_issues: [
        { issue: 'Password reset', frequency: '23%', suggested_automation: true },
        { issue: 'Billing inquiry', frequency: '18%', suggested_automation: true },
        { issue: 'Feature request', frequency: '15%', suggested_automation: false },
        { issue: 'Bug report', frequency: '12%', suggested_automation: false }
      ],
      avg_response_quality_score: 94.5,
      sentiment_improvement: '+18% after implementation',
      chatbot_training_data_rows: 450
    }
  })
};

async function executeTask(taskId) {
  const client = await pool.connect();
  try {
    // Get task with agent info
    const taskRes = await client.query(
      `SELECT t.*, a.category, a.name as agent_name
       FROM tasks t JOIN agents a ON t.agent_id = a.id
       WHERE t.id = $1`,
      [taskId]
    );
    if (taskRes.rows.length === 0) return;
    const task = taskRes.rows[0];

    // Update to processing
    await client.query(
      `UPDATE tasks SET status = 'processing', started_at = NOW() WHERE id = $1`,
      [taskId]
    );

    // Simulate processing time (5-30 seconds)
    const processingTime = Math.floor(Math.random() * 25000) + 5000;

    setTimeout(async () => {
      const innerClient = await pool.connect();
      try {
        // Generate output based on category
        const generator = outputGenerators[task.category] || outputGenerators['Research & Analysis'];
        const output = generator(task.title, task.description);

        // 97% success rate simulation
        const succeeded = Math.random() < 0.97;

        if (succeeded) {
          await innerClient.query(
            `UPDATE tasks SET status = 'completed', output_data = $1, completed_at = NOW() WHERE id = $2`,
            [JSON.stringify(output), taskId]
          );

          // Update agent stats
          await innerClient.query(
            `UPDATE agents SET tasks_completed = tasks_completed + 1 WHERE id = $1`,
            [task.agent_id]
          );
        } else {
          await innerClient.query(
            `UPDATE tasks SET status = 'failed', error_message = 'Agent processing timeout - please retry', completed_at = NOW() WHERE id = $1`,
            [taskId]
          );

          // Refund user
          await innerClient.query(
            `UPDATE users SET balance = balance + $1 WHERE id = $2`,
            [task.cost, task.user_id]
          );
          await innerClient.query(
            `INSERT INTO transactions (user_id, type, amount, description, task_id, status)
             VALUES ($1, 'refund', $2, $3, $4, 'completed')`,
            [task.user_id, task.cost, `Refund for failed task: ${task.title}`, taskId]
          );
        }

        console.log(`🤖 Task ${taskId.slice(0,8)} ${succeeded ? 'completed' : 'failed'} (${task.agent_name})`);
      } catch (err) {
        console.error(`❌ Task execution error for ${taskId}:`, err.message);
        await innerClient.query(
          `UPDATE tasks SET status = 'failed', error_message = $1, completed_at = NOW() WHERE id = $2`,
          [err.message, taskId]
        );
      } finally {
        innerClient.release();
      }
    }, processingTime);

  } catch (err) {
    console.error(`❌ Task start error for ${taskId}:`, err.message);
  } finally {
    client.release();
  }
}

module.exports = { executeTask };
