import { analyzeCode } from './code-analysis.mjs';

// Only authored syntax goals are constrained; behavior remains the runner's responsibility.
export function analyzeRecoverySource(variant, source) {
  const context = variant.exercise.runner.kind === 'module-files' ? 'module' : 'function-body';
  const analysis = analyzeCode(source, { context });
  if (analysis.status !== 'valid') return { status: analysis.status, message: analysis.status === 'incomplete' ? '아직 열린 괄호나 작성 중인 부분이 있어요.' : '문법을 확인해요. ' + (analysis.error?.message || '') };
  if (!variant.structure) return { status: 'valid' };
  const body = context === 'function-body' ? analysis.ast.body[0].body.body : analysis.ast.body;
  const rule = variant.structure;
  if (rule.declarationKind) {
    const declarations = body.filter(node => node.type === 'VariableDeclaration' && node.kind === rule.declarationKind)
      .flatMap(node => node.declarations).filter(node => node.id.type === 'Identifier' && (!rule.bindingName || node.id.name === rule.bindingName));
    if (!declarations.length) return { status: 'structure-mismatch', message: `이번에는 ${rule.declarationKind}${rule.bindingName ? ' ' + rule.bindingName : ''} 선언을 직접 연습해요.` };
    if (rule.requiresAssignment) {
      const names = declarations.map(node => node.id.name);
      const assigned = body.some(node => node.type === 'ExpressionStatement'
        && ((node.expression.type === 'AssignmentExpression' && node.expression.left.type === 'Identifier' && names.includes(node.expression.left.name))
          || (node.expression.type === 'UpdateExpression' && node.expression.argument.type === 'Identifier' && names.includes(node.expression.argument.name))));
      if (!assigned) return { status: 'structure-mismatch', message: 'let으로 만든 이름의 값을 다음 줄에서 다시 바꿔 보세요.' };
    }
  }
  const functions = new Map();
  for (const statement of body) {
    const node = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (node?.type === 'FunctionDeclaration') functions.set(node.id.name, node);
    if (node?.type === 'VariableDeclaration') for (const declaration of node.declarations) {
      if (declaration.id.type === 'Identifier' && ['FunctionExpression', 'ArrowFunctionExpression'].includes(declaration.init?.type)) functions.set(declaration.id.name, declaration.init);
    }
  }
  for (const name of rule.requiredFunctionNames || []) {
    if (!functions.has(name)) return { status: 'structure-mismatch', message: `이번에는 ${name} 함수를 따로 정의해요.` };
  }
  const callsWithin = root => {
    const calls = [];
    const visit = node => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) { node.forEach(visit); return; }
      if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) return;
      if (node.type === 'CallExpression') calls.push(node);
      Object.values(node).forEach(visit);
    };
    visit(root);
    return calls;
  };
  const mainCalls = callsWithin(context === 'function-body' ? body : functions.get('solve')?.body);
  for (const name of rule.requiredCalls || []) {
    if (!mainCalls.some(call => call.callee.type === 'Identifier' && call.callee.name === name)) return { status: 'structure-mismatch', message: `solve 안에서 ${name}(...)를 호출해 결과를 이어 주세요.` };
  }
  for (const name of rule.requiredMethods || []) {
    if (!mainCalls.some(call => call.callee.type === 'MemberExpression' && (call.callee.computed ? call.callee.property.type === 'Literal' && call.callee.property.value === name : call.callee.property.name === name))) return { status: 'structure-mismatch', message: `이번에는 ${name}(...) 메서드를 사용해 연습해요.` };
  }
  for (const requirement of rule.requiredParameterCalls || []) {
    const fn = functions.get(requirement.functionName);
    const parameter = fn?.params[requirement.parameterIndex];
    const name = parameter?.type === 'Identifier' ? parameter.name : null;
    const count = name ? callsWithin(fn.body).filter(call => call.callee.type === 'Identifier' && call.callee.name === name).length : 0;
    if (count < requirement.minimumCalls) return { status: 'structure-mismatch', message: `${requirement.functionName} 안에서 전달받은 함수를 ${requirement.minimumCalls}번 직접 호출해요.` };
  }
  return { status: 'valid' };
}
