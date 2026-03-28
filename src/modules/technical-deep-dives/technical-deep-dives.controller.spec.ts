import { NotFoundException } from '@nestjs/common';

import { TechnicalDeepDivesController } from './technical-deep-dives.controller';

describe('TechnicalDeepDivesController', () => {
  const service: {
    getBundle: jest.Mock;
    list: jest.Mock;
    getFilterFacets: jest.Mock;
    findByExternalId: jest.Mock;
    findById: jest.Mock;
  } = {
    getBundle: jest.fn(),
    list: jest.fn(),
    getFilterFacets: jest.fn(),
    findByExternalId: jest.fn(),
    findById: jest.fn(),
  };
  const controller = new TechnicalDeepDivesController(service as never);

  beforeEach(() => jest.clearAllMocks());

  it('getBundle returns slug and row', async () => {
    service.getBundle.mockResolvedValue({ id: 'b1', slug: 'faang-platform-v1' });
    await expect(controller.getBundle()).resolves.toMatchObject({
      slug: 'faang-platform-v1',
      bundle: { id: 'b1' },
    });
  });

  it('getBundle throws when missing', async () => {
    service.getBundle.mockResolvedValue(null);
    await expect(controller.getBundle('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('list merges limit into pageSize', async () => {
    service.list.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });
    await controller.list({ limit: 20 } as never);
    expect(service.list).toHaveBeenCalledWith(expect.objectContaining({ pageSize: 20 }));
  });

  it('filters returns facets with data wrapper', async () => {
    service.getFilterFacets.mockResolvedValue({
      patterns: ['A'],
      difficulties: ['B'],
      roles: ['C'],
      questionTypes: ['D'],
    });
    await expect(controller.filters()).resolves.toEqual({
      patterns: ['A'],
      difficulties: ['B'],
      roles: ['C'],
      questionTypes: ['D'],
      data: { patterns: ['A'], difficulties: ['B'], roles: ['C'], questionTypes: ['D'] },
    });
  });
});
