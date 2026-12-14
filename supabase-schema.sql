-- ============================================
-- 归途 JobTracker - Supabase 数据库建表脚本
-- 在 Supabase 后台 SQL Editor 中执行
-- ============================================

-- 1. 投递记录表（核心）
CREATE TABLE job_applications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  company_name TEXT NOT NULL,
  position TEXT NOT NULL,
  channel TEXT,
  status TEXT DEFAULT 'applied' CHECK (status IN ('applied', 'viewed', 'interviewing', 'closed')),
  salary TEXT,
  commute_time TEXT,
  tags TEXT[] DEFAULT '{}',
  apply_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  has_offer BOOLEAN DEFAULT FALSE,
  needs_followup BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 面试记录表
CREATE TABLE interviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  application_id UUID REFERENCES job_applications(id) ON DELETE SET NULL,
  interview_time TIMESTAMPTZ NOT NULL,
  location TEXT,
  contact_person TEXT,
  contact_phone TEXT,
  prep_checklist JSONB DEFAULT '[]',
  review_rating INTEGER CHECK (review_rating >= 1 AND review_rating <= 5),
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 用户扩展信息表（可选，Supabase Auth 已有基础用户表）
CREATE TABLE user_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  nickname TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 4. RLS (Row Level Security) 策略
-- 确保用户只能看到自己的数据
-- ============================================

-- 启用 RLS
ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- job_applications: 用户只能操作自己的记录
CREATE POLICY "用户查看自己的投递" ON job_applications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "用户创建自己的投递" ON job_applications
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "用户更新自己的投递" ON job_applications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "用户删除自己的投递" ON job_applications
  FOR DELETE USING (auth.uid() = user_id);

-- interviews: 用户只能操作自己的面试
CREATE POLICY "用户查看自己的面试" ON interviews
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "用户创建自己的面试" ON interviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "用户更新自己的面试" ON interviews
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "用户删除自己的面试" ON interviews
  FOR DELETE USING (auth.uid() = user_id);

-- user_profiles: 用户只能操作自己的资料
CREATE POLICY "用户查看自己的资料" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "用户创建自己的资料" ON user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "用户更新自己的资料" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- ============================================
-- 5. 索引（提升查询性能）
-- ============================================
CREATE INDEX idx_applications_user ON job_applications(user_id);
CREATE INDEX idx_applications_status ON job_applications(user_id, status);
CREATE INDEX idx_interviews_user ON interviews(user_id);
CREATE INDEX idx_interviews_time ON interviews(user_id, interview_time);
