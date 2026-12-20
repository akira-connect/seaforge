/**
 * Confluence Dashboard - Frontend (UI Kit 2)
 *
 * Thin wrapper around shared SeaForgePanel component.
 */
import React from 'react';

import ForgeReconciler from '@forge/react';

import SeaForgePanel from './seaforge-panel';

ForgeReconciler.render(
  <React.StrictMode>
    <SeaForgePanel />
  </React.StrictMode>,
);
