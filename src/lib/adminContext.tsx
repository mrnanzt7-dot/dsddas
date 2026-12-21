import React, { createContext, useContext } from 'react';

interface AdminContextValue {
  siteAdminUid: string | null;
  siteAdminLabel: string;
}

const AdminContext = createContext<AdminContextValue>({
  siteAdminUid: null,
  siteAdminLabel: 'أدمن',
});

export const AdminProvider: React.FC<{
  siteAdminUid: string | null;
  siteAdminLabel?: string;
  children: React.ReactNode;
}> = ({ siteAdminUid, siteAdminLabel = 'أدمن', children }) => (
  <AdminContext.Provider value={{ siteAdminUid, siteAdminLabel }}>
    {children}
  </AdminContext.Provider>
);

export function useSiteAdmin(): AdminContextValue {
  return useContext(AdminContext);
}

export function useIsSiteAdmin(uid?: string | null): boolean {
  const { siteAdminUid } = useContext(AdminContext);
  return Boolean(uid && siteAdminUid && uid === siteAdminUid);
}
