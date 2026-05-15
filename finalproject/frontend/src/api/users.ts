import axios from './client';

export interface UserListItem {
  id: number;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface PaginatedUsers {
  items: UserListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface UserPatch {
  role?: string;
  is_active?: boolean;
}

export interface MetricsResponse {
  total_submissions: number;
  avg_turnaround_business_days: number | null;
}

export const usersApi = {
  searchUsers: (q: string | undefined, page = 1, pageSize = 20) =>
    axios
      .get<PaginatedUsers>('/users', { params: { q, page, page_size: pageSize } })
      .then((r) => r.data),

  updateUser: (id: number, patch: UserPatch) =>
    axios.patch<UserListItem>(`/users/${id}`, patch).then((r) => r.data),
};

export const adminApi = {
  getMetrics: () => axios.get<MetricsResponse>('/admin/metrics').then((r) => r.data),
};
