/**
 * 日志存储（文件存储）
 * 使用 JSON 文件持久化日志数据
 */

import { promises as fs } from 'fs';
import path from 'path';

export interface LogEntry {
  id: string;
  timestamp: string;
  action: "start" | "stop";
  status: "success" | "error";
  source?: "webhook" | "panel"; // 操作来源：webhook 或控制面板
  requestId?: string;
  message: string;
  error?: string;
}

// 日志文件路径 - 在 Vercel 中使用 /tmp 目录（唯一可写目录）
const LOGS_DIR = process.env.VERCEL ? '/tmp' : path.join(process.cwd(), 'data');
const LOGS_FILE = path.join(LOGS_DIR, 'logs.json');
const MAX_LOGS = Number(process.env.NEXT_PUBLIC_MAX_LOGS) ?? 10000; // 最多保存 10000 条日志

/**
 * 确保日志文件和目录存在
 */
async function ensureLogsFile(): Promise<void> {
  try {
    await fs.mkdir(LOGS_DIR, { recursive: true });
    await fs.access(LOGS_FILE);
  } catch {
    // 文件不存在，创建空数组
    await fs.writeFile(LOGS_FILE, JSON.stringify([], null, 2), 'utf-8');
  }
}

/**
 * 添加日志
 */
export async function addLog(entry: Omit<LogEntry, "id" | "timestamp">): Promise<LogEntry> {
  await ensureLogsFile();
  
  const log: LogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substring(7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };

  // 读取现有日志
  const content = await fs.readFile(LOGS_FILE, 'utf-8');
  const logs: LogEntry[] = JSON.parse(content || '[]');

  // 添加到开头
  logs.unshift(log);

  // 限制日志数量
  if (logs.length > MAX_LOGS) {
    logs.splice(MAX_LOGS);
  }

  // 写回文件
  await fs.writeFile(LOGS_FILE, JSON.stringify(logs, null, 2), 'utf-8');

  return log;
}

/**
 * 获取日志统计信息
 */
export async function getLogsStats(): Promise<{ total: number; errorCount: number }> {
  await ensureLogsFile();
  
  const content = await fs.readFile(LOGS_FILE, 'utf-8');
  const logs: LogEntry[] = JSON.parse(content || '[]');
  
  return {
    total: logs.length,
    errorCount: logs.filter(log => log.status !== "success").length,
  };
}

/**
 * 获取日志
 * @param limit 限制返回数量
 * @param filter 过滤类型：'all' | 'error' | 'success'
 * @param search 搜索关键词
 */
export async function getLogs(
  limit?: number,
  filter?: "all" | "error" | "success",
  search?: string
): Promise<LogEntry[]> {
  await ensureLogsFile();
  
  const content = await fs.readFile(LOGS_FILE, 'utf-8');
  let logs: LogEntry[] = JSON.parse(content || '[]');
  
  // 状态过滤
  if (filter === "error") {
    logs = logs.filter(log => log.status !== "success");
  } else if (filter === "success") {
    logs = logs.filter(log => log.status === "success");
  }
  
  // 搜索过滤
  if (search && search.trim()) {
    const query = search.toLowerCase();
    logs = logs.filter(log => 
      log.message.toLowerCase().includes(query) ||
      log.error?.toLowerCase().includes(query) ||
      log.requestId?.toLowerCase().includes(query)
    );
  }
  
  // 限制数量（在过滤和搜索之后）
  if (limit) {
    return logs.slice(0, limit);
  }
  return logs;
}

/**
 * 清空日志
 */
export async function clearLogs(): Promise<void> {
  await ensureLogsFile();
  await fs.writeFile(LOGS_FILE, JSON.stringify([], null, 2), 'utf-8');
}

