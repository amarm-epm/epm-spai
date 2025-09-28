-- AI Prompt Management Library - Development Seed Data
-- File: development_seed.sql
-- Created: 2025-09-28
-- Description: Comprehensive seed data for development environment

-- Clear existing data (in reverse dependency order)
TRUNCATE TABLE audit_logs RESTART IDENTITY CASCADE;
TRUNCATE TABLE user_sessions RESTART IDENTITY CASCADE;
TRUNCATE TABLE search_index RESTART IDENTITY CASCADE;
TRUNCATE TABLE prompt_tags RESTART IDENTITY CASCADE;
TRUNCATE TABLE tags RESTART IDENTITY CASCADE;
TRUNCATE TABLE prompts RESTART IDENTITY CASCADE;
TRUNCATE TABLE folders RESTART IDENTITY CASCADE;
TRUNCATE TABLE users RESTART IDENTITY CASCADE;

-- ============================================================================
-- USERS
-- ============================================================================

INSERT INTO users (id, email, username, password_hash, first_name, last_name, preferences, email_verified) VALUES
-- Demo user 1: John Doe (Data Analyst)
('550e8400-e29b-41d4-a716-446655440001', 'john.doe@example.com', 'johndoe', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBdXzogKLzPadu', 'John', 'Doe',
 '{"theme": "dark", "language": "en", "auto_save": true, "search_history": ["python analysis", "data visualization"]}', true),

-- Demo user 2: Jane Smith (Content Writer)
('550e8400-e29b-41d4-a716-446655440002', 'jane.smith@example.com', 'janesmith', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBdXzogKLzPadu', 'Jane', 'Smith',
 '{"theme": "light", "language": "en", "auto_save": true, "editor_font_size": 14}', true),

-- Demo user 3: Alex Johnson (Product Manager)
('550e8400-e29b-41d4-a716-446655440003', 'alex.johnson@example.com', 'alexj', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewdBdXzogKLzPadu', 'Alex', 'Johnson',
 '{"theme": "dark", "language": "en", "auto_save": false, "sidebar_width": 280}', true);

-- ============================================================================
-- FOLDERS - John Doe's Organization
-- ============================================================================

-- Root folders for John Doe
INSERT INTO folders (id, user_id, parent_id, name, description, sort_order, metadata) VALUES
-- Level 0 (Root folders)
('660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', NULL, 'Work Projects', 'Professional work-related prompts and templates', 1, '{"icon": "briefcase", "color": "#3B82F6"}'),
('660e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', NULL, 'Personal', 'Personal prompts and creative projects', 2, '{"icon": "user", "color": "#10B981"}'),
('660e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', NULL, 'Research', 'Research and learning materials', 3, '{"icon": "book", "color": "#8B5CF6"}'),

-- Level 1 (Work Projects subfolders)
('660e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'Data Analysis', 'Data science and analytics prompts', 1, '{"icon": "chart-bar", "color": "#F59E0B"}'),
('660e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'Machine Learning', 'ML and AI development prompts', 2, '{"icon": "cpu", "color": "#EF4444"}'),
('660e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', 'Presentations', 'Business presentation templates', 3, '{"icon": "presentation-chart-line", "color": "#06B6D4"}'),

-- Level 1 (Personal subfolders)
('660e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440002', 'Creative Writing', 'Fiction and creative content prompts', 1, '{"icon": "pencil", "color": "#EC4899"}'),
('660e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440002', 'Learning', 'Educational and skill development prompts', 2, '{"icon": "academic-cap", "color": "#84CC16"}'),

-- Level 2 (Data Analysis subfolders)
('660e8400-e29b-41d4-a716-446655440009', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440004', 'Python Scripts', 'Python-specific analysis prompts', 1, '{"icon": "code", "color": "#3776AB"}'),
('660e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440004', 'SQL Queries', 'Database query templates', 2, '{"icon": "database", "color": "#336791"}');

-- ============================================================================
-- FOLDERS - Jane Smith's Organization
-- ============================================================================

INSERT INTO folders (id, user_id, parent_id, name, description, sort_order, metadata) VALUES
-- Root folders for Jane Smith
('660e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440002', NULL, 'Content Marketing', 'Marketing and content creation prompts', 1, '{"icon": "megaphone", "color": "#F59E0B"}'),
('660e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440002', NULL, 'Copywriting', 'Sales and conversion copy templates', 2, '{"icon": "document-text", "color": "#EF4444"}'),
('660e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440002', NULL, 'Social Media', 'Social media content and engagement', 3, '{"icon": "share", "color": "#8B5CF6"}'),

-- Level 1 (Content Marketing subfolders)
('660e8400-e29b-41d4-a716-446655440014', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440011', 'Blog Posts', 'Blog content templates and ideas', 1, '{"icon": "newspaper", "color": "#10B981"}'),
('660e8400-e29b-41d4-a716-446655440015', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440011', 'Email Campaigns', 'Email marketing templates', 2, '{"icon": "mail", "color": "#06B6D4"}');

-- ============================================================================
-- TAGS
-- ============================================================================

-- Tags for John Doe
INSERT INTO tags (id, user_id, name, color, description, metadata) VALUES
('770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'python', '#3776AB', 'Python programming language', '{"category": "technology"}'),
('770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', 'data-analysis', '#FF6B35', 'Data analysis and insights', '{"category": "methodology"}'),
('770e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', 'visualization', '#4ECDC4', 'Data visualization and charts', '{"category": "output"}'),
('770e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', 'machine-learning', '#95E1D3', 'Machine learning algorithms', '{"category": "technology"}'),
('770e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440001', 'sql', '#336791', 'Database queries and SQL', '{"category": "technology"}'),
('770e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440001', 'pandas', '#150458', 'Pandas data manipulation', '{"category": "library"}'),
('770e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440001', 'beginner', '#84CC16', 'Beginner-friendly prompts', '{"category": "difficulty"}'),
('770e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440001', 'advanced', '#EF4444', 'Advanced techniques', '{"category": "difficulty"}');

-- Tags for Jane Smith
INSERT INTO tags (id, user_id, name, color, description, metadata) VALUES
('770e8400-e29b-41d4-a716-446655440009', '550e8400-e29b-41d4-a716-446655440002', 'copywriting', '#F59E0B', 'Sales and marketing copy', '{"category": "content-type"}'),
('770e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440002', 'blog-post', '#10B981', 'Blog content creation', '{"category": "content-type"}'),
('770e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440002', 'email-marketing', '#06B6D4', 'Email campaign content', '{"category": "channel"}'),
('770e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440002', 'social-media', '#8B5CF6', 'Social media posts', '{"category": "channel"}'),
('770e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440002', 'seo', '#DC2626', 'Search engine optimization', '{"category": "strategy"}'),
('770e8400-e29b-41d4-a716-446655440014', '550e8400-e29b-41d4-a716-446655440002', 'conversion', '#7C3AED', 'Conversion optimization', '{"category": "strategy"}');

-- ============================================================================
-- PROMPTS - John Doe's Data Analysis Prompts
-- ============================================================================

INSERT INTO prompts (id, user_id, folder_id, title, content, description, variables, metadata, usage_count, last_used_at, is_favorite, is_template) VALUES

-- Python Data Analysis Prompts
('880e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440009',
 'Python Data Analysis Starter',
 'Analyze the following dataset and provide comprehensive insights:

Dataset: {{dataset_description}}
Business Context: {{business_context}}

Please perform the following analysis:

1. **Data Quality Assessment**
   - Check for missing values, duplicates, and outliers
   - Assess data types and consistency
   - Provide data quality score and recommendations

2. **Exploratory Data Analysis**
   - Generate descriptive statistics
   - Identify key patterns and trends
   - Create relevant visualizations

3. **Key Insights**
   - Highlight the most important findings
   - Identify correlations and relationships
   - Flag any anomalies or unexpected patterns

4. **Actionable Recommendations**
   - Provide specific, data-driven recommendations
   - Suggest next steps for further analysis
   - Highlight potential business opportunities

Please provide Python code using pandas, matplotlib, and seaborn where appropriate.',
 'A comprehensive template for starting any data analysis project with structured approach',
 '[
   {"name": "dataset_description", "type": "textarea", "description": "Describe the dataset including source, size, and key variables", "required": true},
   {"name": "business_context", "type": "textarea", "description": "Explain the business problem or context for this analysis", "required": true}
 ]',
 '{"complexity": "intermediate", "estimated_time": "45-90 minutes", "tools": ["pandas", "matplotlib", "seaborn"], "output_format": "report"}',
 15, '2025-09-27 14:30:00', true, true),

('880e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440009',
 'Time Series Analysis Template',
 'Perform a comprehensive time series analysis on the following data:

Dataset: {{dataset_name}}
Time Column: {{time_column}}
Target Variable: {{target_variable}}
Frequency: {{frequency}}

Analysis Steps:

1. **Data Preparation**
   - Load and parse datetime columns
   - Handle missing values in time series
   - Set appropriate frequency and fill gaps

2. **Trend Analysis**
   - Decompose the time series (trend, seasonal, residual)
   - Identify long-term trends and patterns
   - Calculate growth rates and percentage changes

3. **Seasonality Detection**
   - Identify seasonal patterns (daily, weekly, monthly, yearly)
   - Quantify seasonal strength
   - Create seasonal plots and heatmaps

4. **Stationarity Testing**
   - Perform Augmented Dickey-Fuller test
   - Apply differencing if needed
   - Verify stationarity after transformations

5. **Forecasting (Optional)**
   - Simple forecasting methods (moving average, exponential smoothing)
   - Suggest appropriate forecasting models
   - Provide forecast accuracy metrics

Code should use pandas, matplotlib, seaborn, and statsmodels.',
 'Template for comprehensive time series analysis and forecasting',
 '[
   {"name": "dataset_name", "type": "text", "description": "Name or description of the time series dataset"},
   {"name": "time_column", "type": "text", "description": "Name of the datetime column"},
   {"name": "target_variable", "type": "text", "description": "Name of the variable to analyze"},
   {"name": "frequency", "type": "select", "options": ["Daily", "Weekly", "Monthly", "Quarterly", "Yearly"], "description": "Expected frequency of the data"}
 ]',
 '{"complexity": "advanced", "estimated_time": "60-120 minutes", "tools": ["pandas", "matplotlib", "statsmodels"], "domain": "time-series"}',
 8, '2025-09-25 09:15:00', false, true),

-- SQL Query Templates
('880e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440010',
 'Customer Segmentation SQL Query',
 'Create a SQL query to segment customers based on their behavior and characteristics:

Business Context: {{business_context}}
Database Schema: {{schema_info}}

Required Segmentation Criteria:
- Purchase frequency: {{frequency_criteria}}
- Purchase value: {{value_criteria}}
- Recency: {{recency_criteria}}

Generate a comprehensive SQL query that:

1. **Customer Metrics Calculation**
   ```sql
   -- Calculate RFM metrics (Recency, Frequency, Monetary)
   WITH customer_metrics AS (
     SELECT
       customer_id,
       DATEDIFF(CURRENT_DATE, MAX(order_date)) as recency_days,
       COUNT(DISTINCT order_id) as frequency,
       SUM(order_value) as monetary_value
     FROM orders
     WHERE order_date >= DATE_SUB(CURRENT_DATE, INTERVAL 12 MONTH)
     GROUP BY customer_id
   )
   ```

2. **Segmentation Logic**
   - High Value / High Frequency → Champions
   - High Value / Low Frequency → Potential Loyalists
   - Low Value / High Frequency → Price Sensitive
   - Low Value / Low Frequency → At Risk

3. **Results Summary**
   - Count of customers per segment
   - Average metrics per segment
   - Business insights and recommendations

Please adapt the query structure to match the provided schema.',
 'SQL template for customer segmentation analysis using RFM methodology',
 '[
   {"name": "business_context", "type": "textarea", "description": "Describe the business and customer base"},
   {"name": "schema_info", "type": "textarea", "description": "Provide relevant table schemas and relationships"},
   {"name": "frequency_criteria", "type": "text", "description": "How to define high vs low frequency customers"},
   {"name": "value_criteria", "type": "text", "description": "How to define high vs low value customers"},
   {"name": "recency_criteria", "type": "text", "description": "How to define recent vs dormant customers"}
 ]',
 '{"complexity": "intermediate", "estimated_time": "30-60 minutes", "database": "any", "analysis_type": "segmentation"}',
 12, '2025-09-26 16:45:00', true, true),

-- Machine Learning Prompts
('880e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440005',
 'Classification Model Pipeline',
 'Build a complete machine learning pipeline for the following classification problem:

Problem Description: {{problem_description}}
Target Variable: {{target_variable}}
Dataset Size: {{dataset_size}}
Success Metric: {{success_metric}}

Pipeline Steps:

1. **Data Preprocessing**
   - Handle missing values appropriately
   - Encode categorical variables
   - Scale numerical features if needed
   - Handle class imbalance if present

2. **Feature Engineering**
   - Create relevant derived features
   - Select important features using statistical methods
   - Apply dimensionality reduction if needed

3. **Model Selection**
   - Try multiple algorithms: Logistic Regression, Random Forest, XGBoost
   - Use cross-validation for model comparison
   - Optimize hyperparameters for best model

4. **Model Evaluation**
   - Generate classification report
   - Create confusion matrix and ROC curves
   - Analyze feature importance
   - Validate on holdout test set

5. **Model Interpretation**
   - Explain model predictions
   - Identify key drivers of classification
   - Provide business insights

Use scikit-learn, pandas, and appropriate visualization libraries.',
 'Complete ML pipeline template for classification problems with best practices',
 '[
   {"name": "problem_description", "type": "textarea", "description": "Describe the classification problem and business context"},
   {"name": "target_variable", "type": "text", "description": "Name and description of the target variable"},
   {"name": "dataset_size", "type": "text", "description": "Approximate size of the dataset (rows, columns)"},
   {"name": "success_metric", "type": "select", "options": ["Accuracy", "Precision", "Recall", "F1-Score", "ROC-AUC"], "description": "Primary metric for model evaluation"}
 ]',
 '{"complexity": "advanced", "estimated_time": "120-180 minutes", "tools": ["scikit-learn", "pandas", "xgboost"], "model_type": "classification"}',
 5, '2025-09-24 11:20:00', false, true);

-- ============================================================================
-- PROMPTS - Jane Smith's Content Creation Prompts
-- ============================================================================

INSERT INTO prompts (id, user_id, folder_id, title, content, description, variables, metadata, usage_count, last_used_at, is_favorite, is_template) VALUES

('880e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440014',
 'Blog Post Outline Generator',
 'Create a comprehensive outline for a blog post about {{topic}}.

Target Audience: {{target_audience}}
Content Goal: {{content_goal}}
Tone: {{tone}}
Word Count: {{word_count}} words
SEO Keyword: {{primary_keyword}}

Blog Post Structure:

## 1. Compelling Headline
Create 3-5 headline options that are:
- Attention-grabbing and benefit-focused
- Include the primary keyword naturally
- Under 60 characters for SEO optimization

## 2. Introduction (150-200 words)
- Hook: Start with a compelling statistic, question, or story
- Problem: Identify the pain point your audience faces
- Promise: What will they learn or gain from reading?
- Preview: Brief overview of what the post covers

## 3. Main Content Sections
Create 3-5 main sections with:

### Section 1: [Section Title]
- Key points to cover (3-4 bullet points)
- Supporting evidence or examples
- Actionable tips or insights

### Section 2: [Section Title]
- Key points to cover (3-4 bullet points)
- Supporting evidence or examples
- Actionable tips or insights

### Section 3: [Section Title]
- Key points to cover (3-4 bullet points)
- Supporting evidence or examples
- Actionable tips or insights

## 4. Conclusion (100-150 words)
- Summarize key takeaways
- Reinforce the main benefit
- Strong call-to-action
- Next steps for readers

## 5. SEO Optimization Notes
- Primary keyword placement strategy
- Related keywords to include naturally
- Meta description suggestion (155 characters)
- Internal and external linking opportunities

Make the outline engaging, informative, and actionable for the target audience.',
 'Comprehensive blog post outline generator with SEO optimization',
 '[
   {"name": "topic", "type": "text", "description": "Main topic or subject of the blog post", "required": true},
   {"name": "target_audience", "type": "text", "description": "Who is the primary audience for this content?", "required": true},
   {"name": "content_goal", "type": "select", "options": ["Educate", "Entertain", "Persuade", "Inspire", "Convert"], "description": "What should this content achieve?"},
   {"name": "tone", "type": "select", "options": ["Professional", "Casual", "Friendly", "Authoritative", "Conversational"], "description": "Desired tone of voice"},
   {"name": "word_count", "type": "number", "description": "Target word count for the blog post"},
   {"name": "primary_keyword", "type": "text", "description": "Main SEO keyword to target"}
 ]',
 '{"category": "content-marketing", "difficulty": "beginner", "output_type": "outline", "seo_optimized": true}',
 23, '2025-09-27 10:15:00', true, true),

('880e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440015',
 'Email Marketing Campaign Template',
 'Create a complete email marketing campaign for {{campaign_type}}:

Campaign Details:
- Product/Service: {{product_service}}
- Target Audience: {{target_audience}}
- Campaign Goal: {{campaign_goal}}
- Send Date: {{send_date}}
- List Size: {{list_size}}

Email Campaign Structure:

## Subject Line Options
Create 5 compelling subject line options:
1. Urgency-based: [Create urgency without being pushy]
2. Benefit-focused: [Highlight the main benefit]
3. Curiosity-driven: [Create intrigue and interest]
4. Personal: [Make it feel personalized]
5. Direct: [Clear and straightforward approach]

## Email Content

### Header/Pre-header
- Pre-header text (90 characters): [Preview text that appears after subject line]
- Header design notes: [Logo placement, brand colors, etc.]

### Opening/Greeting
- Personalized greeting
- Context setting (why they''re receiving this email)
- Connection to previous interactions if applicable

### Main Content
**Value Proposition:**
- Clear statement of what you''re offering
- Primary benefit to the recipient
- Social proof or credibility indicators

**Body Content:**
- Main message broken into scannable sections
- 2-3 key points maximum
- Supporting details and benefits
- Address potential objections

**Visual Elements:**
- Image suggestions and placement
- Design elements that support the message
- Mobile-friendly considerations

### Call-to-Action (CTA)
- Primary CTA button text and placement
- Secondary CTA if applicable
- Urgency or scarcity elements
- Landing page requirements

### Closing
- Personal sign-off
- Contact information
- Social media links
- Unsubscribe and legal requirements

## Campaign Metrics to Track
- Open rate target: {{open_rate_target}}%
- Click-through rate target: {{ctr_target}}%
- Conversion rate target: {{conversion_target}}%

## A/B Testing Suggestions
- Subject line variations
- CTA button colors/text
- Send time optimization
- Personalization levels

Write the complete email copy with engaging, conversion-focused content.',
 'Complete email marketing campaign template with optimization strategies',
 '[
   {"name": "campaign_type", "type": "select", "options": ["Product Launch", "Promotional Sale", "Newsletter", "Welcome Series", "Re-engagement", "Event Invitation"], "description": "Type of email campaign"},
   {"name": "product_service", "type": "text", "description": "What product or service is being promoted?", "required": true},
   {"name": "target_audience", "type": "text", "description": "Description of the target audience", "required": true},
   {"name": "campaign_goal", "type": "select", "options": ["Drive Sales", "Increase Engagement", "Build Awareness", "Generate Leads", "Nurture Relationships"], "description": "Primary goal of the campaign"},
   {"name": "send_date", "type": "text", "description": "Planned send date and any timing considerations"},
   {"name": "list_size", "type": "text", "description": "Approximate size of email list"},
   {"name": "open_rate_target", "type": "number", "description": "Target open rate percentage"},
   {"name": "ctr_target", "type": "number", "description": "Target click-through rate percentage"},
   {"name": "conversion_target", "type": "number", "description": "Target conversion rate percentage"}
 ]',
 '{"category": "email-marketing", "difficulty": "intermediate", "includes_metrics": true, "includes_testing": true}',
 18, '2025-09-26 14:30:00', true, true),

('880e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440013',
 'Social Media Content Calendar',
 'Create a comprehensive social media content calendar for {{platform}} focusing on {{business_type}}.

Campaign Period: {{time_period}}
Posting Frequency: {{posting_frequency}}
Brand Voice: {{brand_voice}}
Primary Goals: {{primary_goals}}

Content Calendar Structure:

## Content Themes by Day
**Monday - Motivation Monday**
- Inspirational quotes related to {{industry}}
- Success stories and case studies
- Goal-setting tips and motivation

**Tuesday - Tutorial Tuesday**
- How-to content and tutorials
- Educational posts about {{industry}}
- Step-by-step guides and tips

**Wednesday - Wisdom Wednesday**
- Industry insights and trends
- Expert opinions and thought leadership
- Data-driven content and statistics

**Thursday - Throwback Thursday**
- Company history and milestones
- Behind-the-scenes content
- Customer success stories

**Friday - Feature Friday**
- Product/service spotlights
- Customer testimonials
- Team member highlights

**Weekend - Community Focus**
- User-generated content
- Community highlights
- Fun, engaging content

## Post Templates

### Educational Post Template
**Caption Structure:**
- Hook: Attention-grabbing opening line
- Value: 3-5 key tips or insights
- Engagement: Question to encourage comments
- CTA: Clear call-to-action
- Hashtags: {{hashtag_strategy}}

### Promotional Post Template
**Caption Structure:**
- Problem identification
- Solution presentation
- Social proof element
- Clear offer or value proposition
- Strong CTA with urgency

### Community Post Template
**Caption Structure:**
- Personal/relatable opening
- Story or question for engagement
- Community building element
- Hashtags for discoverability

## Content Mix Strategy (80/20 Rule)
- 80% Value-driven content (education, entertainment, inspiration)
- 20% Promotional content (products, services, offers)

## Engagement Strategy
- Respond to comments within 2 hours during business hours
- Like and comment on relevant industry posts
- Share user-generated content with permission
- Use stories for behind-the-scenes content

## Hashtag Strategy
- Primary hashtags: [List 5-10 main hashtags]
- Secondary hashtags: [List 10-15 supporting hashtags]
- Trending hashtags: [Research weekly for current trends]
- Branded hashtags: [Create unique brand hashtags]

## Performance Metrics to Track
- Engagement rate (likes, comments, shares)
- Reach and impressions
- Follower growth rate
- Click-through rate to website
- Conversion rate from social traffic

Create {{number_of_posts}} specific post ideas with full captions for the next {{time_period}}.',
 'Comprehensive social media content calendar with engagement strategies',
 '[
   {"name": "platform", "type": "select", "options": ["Instagram", "Facebook", "LinkedIn", "Twitter", "TikTok", "YouTube"], "description": "Primary social media platform"},
   {"name": "business_type", "type": "text", "description": "Type of business or industry", "required": true},
   {"name": "time_period", "type": "select", "options": ["1 week", "2 weeks", "1 month", "3 months"], "description": "Calendar time period"},
   {"name": "posting_frequency", "type": "select", "options": ["Daily", "5x per week", "3x per week", "Weekly"], "description": "How often to post"},
   {"name": "brand_voice", "type": "select", "options": ["Professional", "Casual", "Humorous", "Inspirational", "Educational"], "description": "Brand voice and tone"},
   {"name": "primary_goals", "type": "text", "description": "Main goals for social media presence"},
   {"name": "industry", "type": "text", "description": "Specific industry or niche"},
   {"name": "hashtag_strategy", "type": "text", "description": "Current hashtag approach or preferences"},
   {"name": "number_of_posts", "type": "number", "description": "Number of specific post ideas to generate"}
 ]',
 '{"category": "social-media", "difficulty": "intermediate", "includes_calendar": true, "includes_metrics": true}',
 14, '2025-09-25 16:20:00', false, true);

-- ============================================================================
-- PROMPT TAGS ASSOCIATIONS
-- ============================================================================

-- John Doe's prompt tags
INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES
-- Python Data Analysis Starter
('880e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001'), -- python
('880e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001'), -- data-analysis
('880e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440006', '550e8400-e29b-41d4-a716-446655440001'), -- pandas
('880e8400-e29b-41d4-a716-446655440001', '770e8400-e29b-41d4-a716-446655440007', '550e8400-e29b-41d4-a716-446655440001'), -- beginner

-- Time Series Analysis Template
('880e8400-e29b-41d4-a716-446655440002', '770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001'), -- python
('880e8400-e29b-41d4-a716-446655440002', '770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001'), -- data-analysis
('880e8400-e29b-41d4-a716-446655440002', '770e8400-e29b-41d4-a716-446655440003', '550e8400-e29b-41d4-a716-446655440001'), -- visualization
('880e8400-e29b-41d4-a716-446655440002', '770e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440001'), -- advanced

-- Customer Segmentation SQL Query
('880e8400-e29b-41d4-a716-446655440003', '770e8400-e29b-41d4-a716-446655440005', '550e8400-e29b-41d4-a716-446655440001'), -- sql
('880e8400-e29b-41d4-a716-446655440003', '770e8400-e29b-41d4-a716-446655440002', '550e8400-e29b-41d4-a716-446655440001'), -- data-analysis

-- Classification Model Pipeline
('880e8400-e29b-41d4-a716-446655440004', '770e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001'), -- python
('880e8400-e29b-41d4-a716-446655440004', '770e8400-e29b-41d4-a716-446655440004', '550e8400-e29b-41d4-a716-446655440001'), -- machine-learning
('880e8400-e29b-41d4-a716-446655440004', '770e8400-e29b-41d4-a716-446655440008', '550e8400-e29b-41d4-a716-446655440001'); -- advanced

-- Jane Smith's prompt tags
INSERT INTO prompt_tags (prompt_id, tag_id, created_by) VALUES
-- Blog Post Outline Generator
('880e8400-e29b-41d4-a716-446655440005', '770e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440002'), -- blog-post
('880e8400-e29b-41d4-a716-446655440005', '770e8400-e29b-41d4-a716-446655440013', '550e8400-e29b-41d4-a716-446655440002'), -- seo

-- Email Marketing Campaign Template
('880e8400-e29b-41d4-a716-446655440006', '770e8400-e29b-41d4-a716-446655440011', '550e8400-e29b-41d4-a716-446655440002'), -- email-marketing
('880e8400-e29b-41d4-a716-446655440006', '770e8400-e29b-41d4-a716-446655440009', '550e8400-e29b-41d4-a716-446655440002'), -- copywriting
('880e8400-e29b-41d4-a716-446655440006', '770e8400-e29b-41d4-a716-446655440014', '550e8400-e29b-41d4-a716-446655440002'), -- conversion

-- Social Media Content Calendar
('880e8400-e29b-41d4-a716-446655440007', '770e8400-e29b-41d4-a716-446655440012', '550e8400-e29b-41d4-a716-446655440002'), -- social-media
('880e8400-e29b-41d4-a716-446655440007', '770e8400-e29b-41d4-a716-446655440009', '550e8400-e29b-41d4-a716-446655440002'); -- copywriting

-- ============================================================================
-- SAMPLE USER SESSIONS
-- ============================================================================

INSERT INTO user_sessions (user_id, session_token, refresh_token, expires_at, ip_address, user_agent) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'session_token_john_1', 'refresh_token_john_1',
 CURRENT_TIMESTAMP + INTERVAL '7 days', '192.168.1.100',
 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'),
('550e8400-e29b-41d4-a716-446655440002', 'session_token_jane_1', 'refresh_token_jane_1',
 CURRENT_TIMESTAMP + INTERVAL '7 days', '192.168.1.101',
 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

-- ============================================================================
-- ANALYTICS AND SAMPLE AUDIT LOGS
-- ============================================================================

-- Sample audit log entries (these would normally be created by triggers)
INSERT INTO audit_logs (user_id, entity_type, entity_id, action, new_values, metadata) VALUES
('550e8400-e29b-41d4-a716-446655440001', 'prompt', '880e8400-e29b-41d4-a716-446655440001', 'view',
 '{"prompt_id": "880e8400-e29b-41d4-a716-446655440001", "title": "Python Data Analysis Starter"}',
 '{"ip_address": "192.168.1.100", "user_agent": "Mozilla/5.0"}'),
('550e8400-e29b-41d4-a716-446655440002', 'prompt', '880e8400-e29b-41d4-a716-446655440005', 'view',
 '{"prompt_id": "880e8400-e29b-41d4-a716-446655440005", "title": "Blog Post Outline Generator"}',
 '{"ip_address": "192.168.1.101", "user_agent": "Mozilla/5.0"}');

-- Update usage statistics for recently used prompts
UPDATE prompts SET usage_count = usage_count + 1, last_used_at = CURRENT_TIMESTAMP - INTERVAL '2 hours'
WHERE id IN ('880e8400-e29b-41d4-a716-446655440001', '880e8400-e29b-41d4-a716-446655440005');

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify data integrity
SELECT 'Users created' as entity, COUNT(*) as count FROM users
UNION ALL
SELECT 'Folders created' as entity, COUNT(*) as count FROM folders
UNION ALL
SELECT 'Prompts created' as entity, COUNT(*) as count FROM prompts
UNION ALL
SELECT 'Tags created' as entity, COUNT(*) as count FROM tags
UNION ALL
SELECT 'Prompt-Tag associations' as entity, COUNT(*) as count FROM prompt_tags
UNION ALL
SELECT 'Search index entries' as entity, COUNT(*) as count FROM search_index;

-- Verify folder hierarchy integrity
SELECT
    f.name as folder_name,
    f.depth,
    f.path,
    p.name as parent_name
FROM folders f
LEFT JOIN folders p ON f.parent_id = p.id
ORDER BY f.user_id, f.depth, f.sort_order;

-- Verify search index is populated
SELECT
    p.title,
    si.searchable_content,
    si.base_rank * si.usage_rank * si.freshness_rank as total_rank
FROM prompts p
JOIN search_index si ON p.id = si.prompt_id
LIMIT 5;

-- Development seed data creation completed successfully
SELECT 'Development seed data created successfully' as status,
       NOW() as created_at;