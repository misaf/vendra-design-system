'use client';

import dynamic from 'next/dynamic';

const DemoNotFound = dynamic(() => import('./_document/DemoNotFound'));

export default function NotFound() {
  return <DemoNotFound />;
}
