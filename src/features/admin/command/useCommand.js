import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { commandApi } from './api.js';

const key = (...parts) => ['admin', 'command', ...parts];
const list = (name, fn) => (params) =>
  useQuery({ queryKey: key(name, params), queryFn: () => fn(params), placeholderData: keepPreviousData, retry: false });
const one = (name, fn) => (arg) =>
  useQuery({
    queryKey: key(name, arg ?? null),
    queryFn: () => fn(arg),
    enabled: arg === undefined || (arg !== null && arg !== ''),
    retry: false,
  });

export const useCommandOverview = () =>
  useQuery({ queryKey: key('overview'), queryFn: commandApi.overview, retry: false, refetchInterval: 60000 });
export const useCommandTrends = (days) =>
  useQuery({ queryKey: key('trends', days), queryFn: () => commandApi.trends(days), placeholderData: keepPreviousData, retry: false });
export const useCommandFinance = one('finance', commandApi.finance);
export const useCommandTransactions = list('transactions', commandApi.transactions);
export const useCommandOrganizations = list('organizations', commandApi.organizations);
export const useCommandOrganization = one('organization', commandApi.organization);
export const useCommandDomains = list('domains', commandApi.domains);
export const useCommandUsers = list('users', commandApi.users);
export const useCommandUser = one('user', commandApi.user);
export const useCommandExams = list('exams', commandApi.exams);
export const useCommandSubscriptions = list('subscriptions', commandApi.subscriptions);
export const useCommandActivity = list('activity', commandApi.activity);
export const useCommandEverybody = one('everybody', commandApi.everybody);
export const useCommandSystem = one('system', commandApi.system);
