import { extendExpect } from './expect-extensions';
import { unparsedApexBundleFromRawString, generateDocs } from './test-helpers';
import { assertEither } from '../../test-helpers/assert-either';

describe('Generates enum documentation', () => {
  beforeAll(() => {
    extendExpect();
  });

  describe('documentation content', () => {
    it('displays values', async () => {
      const input = `
      public enum MyEnum {
        VALUE1,
        VALUE2
      }
      `;

      const result = await generateDocs([unparsedApexBundleFromRawString(input)])();
      expect(result).documentationBundleHasLength(1);
      assertEither(result, (data) => expect(data).firstDocContains('## Values'));
      assertEither(result, (data) => expect(data).firstDocContains('VALUE1'));
      assertEither(result, (data) => expect(data).firstDocContains('VALUE2'));
    });

    it('displays values sorted when sortAlphabetically is true', async () => {
      const input = `
      public enum MyEnum {
        VALUE2,
        VALUE1
      }
      `;

      const result = await generateDocs([unparsedApexBundleFromRawString(input)], { sortAlphabetically: true })();
      expect(result).documentationBundleHasLength(1);
      assertEither(result, (data) => expect(data).firstDocContains('## Values'));
      assertEither(result, (data) => {
        const value1Index = data.docs[0].content.indexOf('VALUE1');
        const value2Index = data.docs[0].content.indexOf('VALUE2');
        expect(value1Index).toBeLessThan(value2Index);
      });
    });

    it('does not sort values when sortAlphabetically is false', async () => {
      const input = `
      public enum MyEnum {
        VALUE2,
        VALUE1
      }
      `;

      const result = await generateDocs([unparsedApexBundleFromRawString(input)], { sortAlphabetically: false })();
      expect(result).documentationBundleHasLength(1);
      assertEither(result, (data) => expect(data).firstDocContains('## Values'));
      assertEither(result, (data) => {
        const value1Index = data.docs[0].content.indexOf('VALUE1');
        const value2Index = data.docs[0].content.indexOf('VALUE2');
        expect(value1Index).toBeGreaterThan(value2Index);
      });
    });

    it.each([
      [
        'escapes pipes, including inside inline code',
        '/** @description a | b, `x | y` */',
        '| VALUE1 | a \\| b, `x \\| y` |',
      ],
      ['keeps pipes that are already escaped', '/** @description a \\| b */', '| VALUE1 | a \\| b |'],
      [
        'keeps multi-paragraph descriptions on one row',
        '/**\n * @description First line.\n *\n * Second paragraph.\n */',
        '| VALUE1 | First line. Second paragraph. |',
      ],
    ])('table cell %s', async (_: string, docComment: string, expectedRow: string) => {
      const input = `
      public enum MyEnum {
        ${docComment}
        VALUE1
      }
      `;

      const result = await generateDocs([unparsedApexBundleFromRawString(input)])();
      assertEither(result, (data) => expect(data).firstDocContains(expectedRow));
    });
  });
});
