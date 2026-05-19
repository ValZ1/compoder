jest.mock('mongoose', () => ({
  Schema: jest.fn(),
  model: jest.fn(),
  connect: jest.fn(),
  Types: { ObjectId: { isValid: () => true } },
}));

jest.mock('@/lib/db/mongo', () => ({
  connectToDatabase: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/db/codegen/schema', () => ({
  CodegenModel: {
    findById: jest.fn(),
    updateOne: jest.fn(),
  },
}));

import { GET } from '../[id]/export/route';
import { CodegenModel } from '@/lib/db/codegen/schema';

describe('GET /api/codegen/[id]/export', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 404 if template not found', async () => {
    (CodegenModel.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue(null),
    });
    const response = await GET({} as any, { params: { id: 'bad-id' } });
    const json = await response.json();
    expect(response.status).toBe(404);
    expect(json.error).toBe('Codegen not found');
  });

  it('should return 200 and increment exportCount', async () => {
    const mockCodegen = {
      title: 'Test Template',
      description: 'Test desc',
      fullStack: 'React',
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [],
    };
    (CodegenModel.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue(mockCodegen),
    });
    (CodegenModel.updateOne as jest.Mock).mockResolvedValue({});

    const response = await GET({} as any, { params: { id: 'some-id' } });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toMatchObject({
      title: 'Test Template',
      description: 'Test desc',
      fullStack: true,
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [],
    });
    expect(CodegenModel.updateOne).toHaveBeenCalledWith(
      { _id: 'some-id' },
      { $inc: { exportCount: 1 } }
    );
  });

  it('should set correct Content-Disposition header with filename', async () => {
    const mockCodegen = {
      title: 'My Template',
      description: 'desc',
      fullStack: 'React',
      guides: [],
      model: 'gpt-4',
      codeRendererUrl: 'http://test',
      rules: [],
    };
    (CodegenModel.findById as jest.Mock).mockReturnValue({
      lean: jest.fn().mockResolvedValue(mockCodegen),
    });
    (CodegenModel.updateOne as jest.Mock).mockResolvedValue({});

    const response = await GET({} as any, { params: { id: 'some-id' } });
    const header = response.headers.get('Content-Disposition');
    expect(header).toBe('attachment; filename="My%20Template-template.json"');
  });
});