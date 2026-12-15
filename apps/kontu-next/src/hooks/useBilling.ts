'use client';
import { useState } from 'react';
export type Period='monthly'|'yearly'|'lifetime';
export function useBilling(){return useState<Period>('monthly');}
