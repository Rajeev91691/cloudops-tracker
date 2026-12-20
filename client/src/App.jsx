import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { api } from './api/client.js';
import { Layout } from './components/Layout.jsx';
import { Toast } from './components/Toast.jsx';
import { ServiceModal } from './components/ServiceModal.jsx';
import { IncidentModal } from './components/IncidentModal.jsx';
import { IncidentDrawer } from './components/IncidentDrawer.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { OverviewPage } from './pages/OverviewPage.jsx';
import { IncidentsPage } from './pages/IncidentsPage.jsx';
import { ServicesPage } from './pages/ServicesPage.jsx';
import { PublicStatusPage } from './pages/PublicStatusPage.jsx';

export default function App() {
  const [apiHealthy, setApiHealthy] = useState(null);
  const [services, setServices] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshToken, setRefreshToken] = useState(0);

  const [toast, setToast] = useState(null);

  // Modals & drawers
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [savingService, setSavingService] = useState(false);

  const [incidentModalOpen, setIncidentModalOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [savingIncident, setSavingIncident] = useState(false);

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [postingUpdate, setPostingUpdate] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'service' | 'incident', item }
  const [deleting, setDeleting] = useState(false);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [healthRes, servicesRes, metricsRes] = await Promise.all([
        api.health(),
        api.listServices(),
        api.getMetricsOverview(),
      ]);
      setApiHealthy(Boolean(healthRes?.success));
      setServices(servicesRes.data || []);
      setMetrics(metricsRes.data || null);
    } catch (err) {
      setApiHealthy(false);
      setError(err.message || 'Unable to connect to CloudOps API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const refreshAll = useCallback(async () => {
    await loadWorkspaceData();
    setRefreshToken((n) => n + 1);
  }, [loadWorkspaceData]);

  const openIncidentById = useCallback(
    async (id) => {
      try {
        const res = await api.getIncident(id);
        setSelectedIncident(res.data);
      } catch (err) {
        notify(err.message || 'Failed to load incident details.', 'error');
      }
    },
    [notify]
  );

  const handleSaveService = async (payload) => {
    setSavingService(true);
    try {
      if (editingService) {
        await api.updateService(editingService.id, payload);
        notify(`Updated service "${payload.name}".`);
      } else {
        await api.createService(payload);
        notify(`Registered service "${payload.name}".`);
      }
      setServiceModalOpen(false);
      setEditingService(null);
      await refreshAll();
    } finally {
      setSavingService(false);
    }
  };

  const handleSaveIncident = async (payload) => {
    setSavingIncident(true);
    try {
      if (editingIncident) {
        const res = await api.updateIncident(editingIncident.id, payload);
        notify(`Updated incident ${res.data.code}.`);
        if (selectedIncident?.id === editingIncident.id) {
          setSelectedIncident(res.data);
        }
      } else {
        const res = await api.createIncident(payload);
        notify(`Opened incident ${res.data.code}.`);
      }
      setIncidentModalOpen(false);
      setEditingIncident(null);
      await refreshAll();
    } finally {
      setSavingIncident(false);
    }
  };

  const handleAddTimelineUpdate = async (incidentId, payload) => {
    setPostingUpdate(true);
    try {
      const res = await api.addTimelineUpdate(incidentId, payload);
      setSelectedIncident(res.data);
      notify(
        payload.status === 'Resolved'
          ? `Incident ${res.data.code} marked Resolved.`
          : 'Timeline update posted.'
      );
      await refreshAll();
    } finally {
      setPostingUpdate(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'service') {
        await api.deleteService(deleteTarget.item.id);
        notify(`Deleted service "${deleteTarget.item.name}".`);
      } else {
        await api.deleteIncident(deleteTarget.item.id);
        if (selectedIncident?.id === deleteTarget.item.id) {
          setSelectedIncident(null);
        }
        notify(`Deleted incident ${deleteTarget.item.code}.`);
      }
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      notify(err.message || 'Delete failed.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Layout
      apiHealthy={apiHealthy}
      onReportIncident={() => {
        setEditingIncident(null);
        setIncidentModalOpen(true);
      }}
    >
      <Routes>
        <Route
          path="/"
          element={
            <OverviewPage
              metrics={metrics}
              services={services}
              loading={loading}
              error={error}
              onRefresh={refreshAll}
              onSelectIncident={openIncidentById}
            />
          }
        />
        <Route
          path="/incidents"
          element={
            <IncidentsPage
              services={services}
              refreshToken={refreshToken}
              onReportIncident={() => {
                setEditingIncident(null);
                setIncidentModalOpen(true);
              }}
              onSelectIncident={openIncidentById}
            />
          }
        />
        <Route
          path="/services"
          element={
            <ServicesPage
              services={services}
              loading={loading}
              onCreateService={() => {
                setEditingService(null);
                setServiceModalOpen(true);
              }}
              onEditService={(svc) => {
                setEditingService(svc);
                setServiceModalOpen(true);
              }}
              onDeleteService={(svc) => setDeleteTarget({ type: 'service', item: svc })}
            />
          }
        />
        <Route
          path="/status"
          element={<PublicStatusPage services={services} metrics={metrics} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ServiceModal
        open={serviceModalOpen}
        initialService={editingService}
        submitting={savingService}
        onClose={() => {
          setServiceModalOpen(false);
          setEditingService(null);
        }}
        onSubmit={handleSaveService}
      />

      <IncidentModal
        open={incidentModalOpen}
        services={services}
        initialIncident={editingIncident}
        submitting={savingIncident}
        onClose={() => {
          setIncidentModalOpen(false);
          setEditingIncident(null);
        }}
        onSubmit={handleSaveIncident}
      />

      <IncidentDrawer
        incident={selectedIncident}
        updating={postingUpdate}
        onClose={() => setSelectedIncident(null)}
        onAddUpdate={handleAddTimelineUpdate}
        onEdit={(inc) => {
          setEditingIncident(inc);
          setIncidentModalOpen(true);
        }}
        onDelete={(inc) => setDeleteTarget({ type: 'incident', item: inc })}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'service'
            ? `Delete "${deleteTarget?.item?.name}"?`
            : `Delete incident ${deleteTarget?.item?.code}?`
        }
        description={
          deleteTarget?.type === 'service'
            ? 'Resolved incident history linked to this service will also be removed. Services with open incidents cannot be deleted.'
            : 'This permanently deletes the incident and its entire timeline history, and recalculates the affected service status.'
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </Layout>
  );
}
