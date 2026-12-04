import copy
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('contracts', ROOT / 'tooling/contracts.py')
contracts = importlib.util.module_from_spec(spec)
spec.loader.exec_module(contracts)


class AuthoringContractsTest(unittest.TestCase):
    def setUp(self):
        self.pack = Path('test-pack')
        self.bundle = {'manifest': {'defaultLanguage': 'ru', 'name': {'key': 'name'},
            'settings': {'fields': [{'key': 'size', 'valueType': 'integer', 'default': 2,
                                    'label': {'key': 'name'}, 'help': {'key': 'name'}, 'preview': {'kind': 'symbol', 'icon': 'cards'}, 'options': [{'value': 2}, {'value': 3}]}], 'groups': []}},
            'lang': {'ru': {'name': 'Game'}}}

    def check_fails(self, text):
        with self.assertRaisesRegex(ValueError, text):
            contracts.validate_contracts(self.pack, self.bundle)

    def test_valid(self):
        contracts.validate_contracts(self.pack, self.bundle)

    def test_missing_and_empty_translation(self):
        for value in (None, ''):
            with self.subTest(value=value):
                self.bundle['lang']['ru']['name'] = value
                self.check_fails('translation name')

    def test_compiled_config_translation(self):
        self.bundle['sdk'] = {'resourceClosure': {'data': [{'file': 'config/ui.json', 'value': {'text': {'key': 'missing'}}}]}}
        self.check_fails('translation missing')

    def test_config_domain_key_is_not_translation(self):
        self.bundle['sdk'] = {'resourceClosure': {'data': [{'file': 'config/domain.json', 'value': {'key': 'missing'}}]}}
        contracts.validate_contracts(self.pack, self.bundle)

    def test_range_presentation_required(self):
        field = self.bundle['manifest']['settings']['fields'][0]
        field.update(options=[], range={'min': 0, 'max': 4, 'step': 2})
        del field['options']
        field['preview'] = {}
        self.check_fails('needs description and preview')

    def test_unsupported_standard_value_needs_presentation(self):
        field = self.bundle['manifest']['settings']['fields'][0]
        field.update(key='endMode', kind='standard', valueType='string', default='winner', options=[{'value': 'winner'}, {'value': 'custom'}])
        field.pop('help')
        self.check_fails('needs description and preview')

    def test_invalid_parameter_default_and_options(self):
        field = self.bundle['manifest']['settings']['fields'][0]
        for change, error in [({'default': True}, 'default does not match'),
                              ({'default': 4}, 'default is not an option'),
                              ({'options': [{'value': 2}, {'value': 2}]}, 'duplicate option')]:
            with self.subTest(change=change):
                original = copy.deepcopy(field)
                field.update(change)
                self.check_fails(error)
                field.clear()
                field.update(original)

    def test_empty_field_label(self):
        self.bundle['manifest']['settings']['fields'][0]['label'] = ' '
        self.check_fails('missing display label')

    def test_option_override_cannot_erase_description(self):
        self.bundle['manifest']['settings']['fields'][0]['options'][0]['description'] = None
        self.check_fails('needs description and preview')

    def test_multiple_and_range_step(self):
        field = self.bundle['manifest']['settings']['fields'][0]
        field.update(valueType='string', default='a,b', options=[{'value': 'a'}, {'value': 'b'}])
        self.check_fails('default is not an option')
        field['multiple'] = True
        contracts.validate_contracts(self.pack, self.bundle)
        field.update(valueType='integer', default=3, options=[], range={'min': 0, 'max': 10, 'step': 2})
        self.check_fails('range or step')

    def test_duplicate_parameter(self):
        fields = self.bundle['manifest']['settings']['fields']
        fields.append(copy.deepcopy(fields[0]))
        self.check_fails('duplicate parameter')


if __name__ == '__main__':
    unittest.main()
