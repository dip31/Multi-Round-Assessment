import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

const registeredRoutes = [
  '/',
  '/login',
  '/register',
  '/admin/login',
  '/admin/dashboard',
  '/admin/analytics',
  '/admin/review',
  '/admin/pools',
  '/admin/proctoring',
  '/admin/interviewers',
  '/dashboard',
  '/home',
  '/practice',
  '/practice/mcq',
  '/practice/technical-mcq',
  '/practice/combined-mcq',
  '/practice/coding',
  '/practice/interview',
  '/result/:sessionId/:roundId',
  '/practice/result/:sessionId/:roundId',
  '/mock-drive',
  '/mock-drive/:driveId/briefing',
  '/mock-drive/:driveId/orchestrator',
  '/mock-drive/:driveId/inter-round',
  '/mock-drive/:driveId/completion',
  '/mock-drive/available',
  '/mock-drive/applications',
  '/mock-drive/assessments',
  '/mock-drive/interviews',
  '/mock-drive/results',
  '/faculty/dashboard',
  '/tpo/dashboard',
  '/tpo/students',
  '/tpo/mock-drives',
  '/tpo/readiness',
  '/tpo/analytics',
  '/profile',
  '/portfolio',
  '/portfolio/profile',
  '/portfolio/resume',
  '/portfolio/projects',
  '/portfolio/skills',
  '/portfolio/verification',
  '/portfolio/certifications',
  '/portfolio/experience',
  '/portfolio/research',
  '/portfolio/assessment',
  '/portfolio/public/:shareToken',
  '/analytics',
  '/instructions',
  '/aptitude',
  '/coding',
  '/coding/result',
  '/result',
  '/resume-upload',
  '/interview',
  '/interview/retell',
  '/interview/report/:interviewId',
];

test('App.jsx keeps every registered route in the route contract', () => {
  for (const route of registeredRoutes) {
    assert.match(appSource, new RegExp(`path=["']${route.replaceAll('/', '\\/')}["']`), route);
  }
});

test('App.jsx keeps the legacy dashboard redirect and invalid-route fallback', () => {
  assert.match(appSource, /path="\/dashboard"\s+element=\{<Navigate to="\/home" replace \/>\}/);
  assert.match(appSource, /<Route path="\*" element=\{<Navigate to="\/login" replace \/>} \/>/);
});

test('protected role boundaries remain declared in App.jsx', () => {
  assert.match(appSource, /<RoleRoute allowedRoles=\{\['student'\]\}>[\s\S]*<\/RoleRoute>/);
  assert.match(appSource, /<RoleRoute allowedRoles=\{\['faculty', 'admin'\]\}>/);
  assert.match(appSource, /<RoleRoute allowedRoles=\{\['tpo', 'admin'\]\}>/);
  assert.match(appSource, /<RoleRoute allowedRoles=\{\['student', 'faculty', 'tpo', 'admin'\]\}>/);
});
