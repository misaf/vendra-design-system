import React from 'react';
import {Pagination} from './Pagination.tsx';

export function Fixture() {
  const [page, setPage] = React.useState(1);
  const [linkedPage, setLinkedPage] = React.useState(1);
  return (
    <div>
      <Pagination page={page} pageCount={9} onChange={setPage} />
      <Pagination page={4} pageCount={9} href={number => '?page=' + number} label="Linked pages" />
      <Pagination
        page={linkedPage}
        pageCount={9}
        href={number => '?page=' + number}
        onChange={setLinkedPage}
        label="Interactive links"
        previousLabel="Back"
        nextLabel="Forward"
        className="paging-custom"
        style={{marginBlockStart: 8}}
        data-test="interactive-pagination"
      />
      <Pagination page={99} pageCount={9} label="Clamped pages" siblings={0} />
      <Pagination page={1} pageCount={1} label="Single page" />
      <output data-test="linked-page">{linkedPage}</output>
      <output data-test="page">{page}</output>
    </div>
  );
}
